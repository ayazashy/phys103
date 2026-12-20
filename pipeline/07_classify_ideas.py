#!/usr/bin/env python3
"""Map every verified PHYS 103 question (1,044) to exactly one LessonStep (97) and compute exam recurrence stats."""

from __future__ import annotations

import argparse
import re
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

from config import PIPELINE_DIR, REPO_ROOT, atomic_write_json, load_json

LESSONS_DIR = PIPELINE_DIR / "lessons"
PHYS_DATA_PATH = REPO_ROOT / "public" / "data" / "phys103.json"
OVERRIDES_PATH = PIPELINE_DIR / "idea_overrides.json"
OUT_PATH = PIPELINE_DIR / "idea_assignments.json"
EXPECTED_CHAPTERS = [f"ch{i}" for i in range(1, 11)]


def _q_text(q: dict[str, Any]) -> tuple[str, str, str]:
    """Return (stem_lower, stem_plus_opts_lower, full_text_lower)."""
    stem = str(q.get("stem", "") or "")
    opts = " ".join(str(o.get("text", "") or "") for o in q.get("options", []))
    sol = q.get("solution") or {}
    sol_bits = " ".join(
        [
            str(sol.get("rootFormula", "") or ""),
            str(sol.get("formula", "") or ""),
            str(sol.get("hintAr", "") or ""),
            " ".join(str(s) for s in (sol.get("stepsAr") or [])),
        ]
    )
    return stem.lower(), f"{stem} {opts}".lower(), f"{stem} {opts} {sol_bits}".lower()


def _rx(pattern: str, text: str) -> bool:
    return re.search(pattern, text, re.I) is not None


def _classify_multistep_skill(skill_id: str, q: dict[str, Any]) -> str:
    """Physics-grounded sub-idea classification for all 29 multi-step skills."""
    stem, so, full = _q_text(q)

    # --- Chapter 1 ---
    if skill_id == "S1.1":
        # ch1_s1: Base Quantities & SI Standards
        # ch1_s2: Prefixes for Powers of Ten
        # ch1_s3: Dimensional Analysis & Checking Equations
        # ch1_s4: Deriving Power Laws via Dimensional Analysis
        if _rx(r"(micro|nano|pico|femto|mega|giga|tera|kilo|milli|centi|prefix|\\mu\s*m|10\^\{?-?(?:3|6|9|12|15)\}?)", stem) and not _rx(r"dimension", stem):
            return "ch1_s2"
        if _rx(r"(depends?\s+(?:only\s+)?on|proportional\s+to|power\s+law|determine\s+the\s+exponents|values?\s+of\s+(?:the\s+)?exponents|form\s+\$?[a-z].*\^)", stem) and _rx(r"(dimension|unit|\[[mlt]\]|period|acceleration|velocity|frequency)", full):
            return "ch1_s4"
        if _rx(r"(dimension|dimensionally|\[[mlt]\]|si\s+unit\s+of\s+(?:the\s+)?(?:constant|quantity|coefficient|k|c|b|a)|units?\s+of\s+(?:the\s+)?(?:constant|coefficient|k|c|b|a)|consistent|valid|equation.*(?:correct|valid))", full):
            return "ch1_s3"
        if _rx(r"(base\s+quantit|fundamental\s+quantit|derived\s+quantit|si\s+(?:base|standard|unit)\s+(?:for|of)|atomic\s+clock|cesium|platinum|iridium|kilogram|kelvin|mole|candela|ampere|prefix)", full):
            return "ch1_s1"
        return "ch1_s3"

    # --- Chapter 2 ---
    if skill_id == "S2.1":
        # ch2_s1: Position, Displacement & Particle Model
        # ch2_s2: Average Velocity & Average Speed
        if _rx(r"(average\s+speed|average\s+velocity|avg|mean\s+speed|mean\s+velocity|v_\{?(?:avg|av)\}?|\\bar\{?v\}?)", full):
            return "ch2_s2"
        if _rx(r"(displacement|total\s+distance|distance\s+traveled|change\s+in\s+position|particle\s+model|back\s+to\s+(?:its\s+)?(?:starting|initial))", stem):
            return "ch2_s1"
        return "ch2_s2"

    if skill_id == "S2.2":
        # ch2_s3: Instantaneous Velocity & Slope of x–t
        # ch2_s4: Acceleration & Sign Rules
        # ch2_s5: Graphical Relationships Between x, v, and a
        if _rx(r"(figure|fig\.|graph|plot|shown|curve|area\s+under|slope\s+of\s+the)", stem) and _rx(r"(x-t|x\\text\{-\}t|v-t|v\\text\{-\}t|a-t|velocity\s+(?:vs\.?|versus|as\s+a\s+function)|position\s+(?:vs\.?|versus|as\s+a\s+function)|acceleration\s+(?:vs\.?|versus))", full):
            return "ch2_s5"
        if _rx(r"(figure|fig\.|graph|plot)", stem) and _rx(r"(position|velocity|acceleration)", stem):
            return "ch2_s5"
        if _rx(r"(acceleration|accelerating|decelerat|slowing\s+down|speeding\s+up|average\s+acceleration|instantaneous\s+acceleration|a_x\s*=|dv/dt|d\^2x/dt\^2)", full):
            return "ch2_s4"
        return "ch2_s3"

    if skill_id == "S2.3":
        # ch2_s6: Kinematic Equations for Constant Acceleration
        # ch2_s7: Timeless Equation & Braking Problems
        # ch2_s8: Two-Object Chase Problems
        if _rx(r"(two\s+(?:cars?|trains?|trucks?|runners?|balls?|particles?|objects?)|chase|catch(?:es)?\s+up|overtake|pass(?:es)?\s+(?:the\s+|each\s+other)|collide|meet\s+each\s+other|police|speeder|same\s+position|car\s+a.*car\s+b|train\s+a.*train\s+b|runner\s+a.*runner\s+b|ahead\s+of)", stem):
            return "ch2_s8"
        if _rx(r"(brake|braking|stopping\s+distance|comes?\s+to\s+(?:a\s+)?(?:stop|rest|halt)|brought\s+to\s+rest|skid|reaction\s+time)", stem):
            return "ch2_s7"
        if _rx(r"(v_?\{?(?:f|x|xf)\}?\^2\s*=\s*v_?\{?(?:0|i|xi)\}?\^2|v\^2\s*-\s*v_?0\^2|2a\s*(?:\\Delta\s*x|x|d))", full) and not _rx(r"(\btime\b|how\s+long|seconds?)", stem):
            return "ch2_s7"
        return "ch2_s6"

    if skill_id == "S2.4":
        # ch2_s9a: Free Fall Acceleration and Speed
        # ch2_s9b: Turning Point and Vertical Symmetry
        # ch2_s10: Free-Fall Equations from a Height
        if _rx(r"(highest\s+point|maximum\s+height|max\s+height|top\s+of\s+(?:its\s+)?(?:path|flight)|peak|returns?\s+to\s+(?:the\s+)?(?:same|hand|launch|thrower|starting)|passes?\s+the\s+(?:same|thrower)|symmetry|turning\s+point|caught\s+at\s+the\s+same)", full):
            if not _rx(r"(cliff|building|tower|roof|bridge|balcony|window|above\s+the\s+ground)", stem):
                return "ch2_s9b"
            if _rx(r"(highest\s+point|maximum\s+height|at\s+the\s+top)", stem):
                return "ch2_s9b"
        if _rx(r"(cliff|building|tower|roof|bridge|balcony|window|tall|height\s+h|height\s+of\s+\d|dropped\s+from|released\s+from|hits?\s+the\s+ground|reaches?\s+the\s+ground|strikes?\s+the\s+ground|balloon|helicopter|elevator\s+shaft|well)", stem):
            return "ch2_s10"
        if _rx(r"(highest|maximum\s+height|upward|straight\s+up|vertically\s+up|thrown\s+up)", stem):
            return "ch2_s9b"
        return "ch2_s9a"

    # --- Chapter 3 ---
    if skill_id == "S3.2":
        # ch3_s2: Vector and Scalar Quantities
        # ch3_s3: Equality and Graphical Addition of Vectors
        # ch3_s4: Vector Subtraction, Scalar Multiplication & Law of Cosines
        if _rx(r"(law\s+of\s+cosines|subtract|difference|\\vec\{?[ab]\}?\s*-\s*\\vec\{?[ab]\}?|a\s*-\s*b|negative\s+vector|scalar\s+multipl|double|reverse|opposite\s+direction|angle\s+between.*resultant|magnitude\s+of\s+.*-)", full):
            return "ch3_s4"
        if _rx(r"(which\s+of\s+the\s+following\s+is\s+(?:a\s+)?(?:vector|scalar)|scalar\s+quantit|vector\s+quantit)", stem):
            return "ch3_s2"
        return "ch3_s3"

    if skill_id == "S3.3":
        # ch3_s5: Vector Components and Quadrant Signs
        # ch3_s6: Unit Vectors and Component Addition
        # ch3_s7: 3D Vectors and Multi-Vector Resultants
        if _rx(r"(\\hat\{?k\}?|\\mathbf\{?k\}?|three\s+dimensions|3d|3-d|z-axis|z-component|a_z|b_z|three\s+vectors|four\s+vectors|\\vec\{?c\}?.*\\vec\{?d\}?|walks?\s+.*then\s+.*then|flies?\s+.*then\s+.*then)", full):
            return "ch3_s7"
        if _rx(r"(\\hat\{?[ij]\}?|\\mathbf\{?[ij]\}?|unit\s+vector|a\s*\+\s*b|b\s*-\s*a|\\vec\{?[ab]\}?\s*[+\-]\s*\\vec\{?[bc]\}?|2\\vec|3\\vec|sum\s+of\s+(?:the\s+)?two|resultant|c\s*=\s*a)", full):
            return "ch3_s6"
        return "ch3_s5"

    # --- Chapter 4 ---
    if skill_id == "S4.1":
        # ch4_s1: Position, Displacement, and Velocity Vectors
        # ch4_s2: Acceleration Vector and Causes of Acceleration
        # ch4_s3: 2D Motion with Constant Acceleration
        if _rx(r"(constant\s+acceleration|a\s*=\s*\(?[+-]?\d.*\\hat\{?i|starts?\s+from\s+(?:rest|the\s+origin).*acceler|\\vec\{?r\}?\s*=\s*\\vec\{?r\}?_0|\\vec\{?v\}?\s*=\s*\\vec\{?v\}?_0\s*\+\s*\\vec\{?a\}?t|x-y\s+plane.*acceleration.*at\s+t\s*=)", full):
            return "ch4_s3"
        if _rx(r"(average\s+acceleration|instantaneous\s+acceleration|acceleration\s+vector|causes?\s+(?:an\s+)?acceleration|changing\s+(?:its\s+)?direction|magnitude\s+of\s+(?:its\s+)?acceleration|a_\{?avg\}?)", full):
            return "ch4_s2"
        return "ch4_s1"

    if skill_id == "S4.2":
        # ch4_s4a: Projectile Motion and Component Independence
        # ch4_s4b: Velocity and Acceleration Vectors Along Trajectory
        # ch4_s5: Maximum Height and Horizontal Range
        # ch4_s6: Non-Symmetric and Horizontal Projectiles
        if _rx(r"(cliff|building|tower|roof|table|bridge|plane|airplane|helicopter|horizontally\s+(?:from|off|at|launched|fired|thrown)|fired\s+horizontally|thrown\s+horizontally|rolled\s+off|drives?\s+off|lands?\s+.*\b(?:below|above)\b|higher|lower|different\s+(?:elevation|height|level)|above\s+the\s+ground.*angle)", stem):
            return "ch4_s6"
        if _rx(r"(maximum\s+height|max\s+height|horizontal\s+range|range\s+of|how\s+far\s+away|complementary|45\^?\\circ|45°|same\s+range|r\s*=\s*\\frac\{?v|h\s*=\s*\\frac\{?v)", full):
            return "ch4_s5"
        if _rx(r"(at\s+(?:the\s+)?(?:highest|top|peak|maximum)|acceleration\s+at|velocity\s+at\s+the\s+top|speed\s+at\s+the\s+(?:highest|top|peak)|perpendicular|minimum\s+speed|angle\s+between\s+velocity\s+and\s+acceleration|v_y\s*=\s*0)", full):
            return "ch4_s4b"
        if _rx(r"(dropped\s+(?:simultaneously|at\s+the\s+same)|independent|same\s+time\s+to\s+(?:hit|reach)|hit\s+the\s+ground\s+first|time\s+of\s+flight|v_\{?0?x\}?\s*=\s*v_0\s*\\cos|x\s*=\s*v_\{?0?x\}?t)", full):
            return "ch4_s4a"
        return "ch4_s5"

    if skill_id == "S4.3":
        # ch4_s7: Uniform Circular Motion and Centripetal Acceleration
        # ch4_s8: Period, Frequency, and Orbital Speed
        if _rx(r"(period|frequency|revolution|rev/min|rpm|time\s+to\s+complete|one\s+orbit|orbit(?:al)?|seconds?\s+per|per\s+second|2\\pi\s*r|hz|hertz|satellite|ferris|carousel|merry-go-round|clock|minute\s+hand|second\s+hand)", full):
            return "ch4_s8"
        return "ch4_s7"

    if skill_id == "S4.4":
        # ch4_s9: Tangential and Radial Acceleration
        # ch4_s10: Special Cases of Acceleration Along Paths
        if _rx(r"(zero\s+tangential|constant\s+speed|constant\s+magnitude|straight\s+line|always\s+(?:zero|constant|perpendicular)|which\s+statement|special\s+case|a_r\s*=\s*0|a_t\s*=\s*0|non-?uniform.*(?:direction|angle)|angle\s+between\s+.*acceleration\s+and\s+velocity|increasing\s+speed.*angle|decreasing\s+speed.*angle)", stem):
            return "ch4_s10"
        return "ch4_s9"

    # --- Chapter 5 ---
    if skill_id == "S5.1":
        # ch5_s1: The Concept of Force
        # ch5_s2: Newton's First Law and Inertial Frames
        # ch5_s3: Mass and Inertia
        # ch5_s4a: Newton's Second Law and Net Force
        # ch5_s4b: Scaling Force, Mass, and Acceleration
        # ch5_s5: The Gravitational Force and Weight
        # ch5_s6a: Newton's Third Law: Action–Reaction Pairs
        # ch5_s6b: Reaction Pairs and Free-Body Diagrams
        if _rx(r"(third\s+law|action-?reaction|reaction\s+force|equal\s+(?:in\s+magnitude\s+)?and\s+opposite|exerts?\s+a\s+force\s+on|pushes?\s+back|horse\s+and\s+cart|fly\s+hits|windshield|hammer\s+hits|bug\s+hits|collision\s+force)", full):
            if _rx(r"(free-?body|diagram|normal\s+force.*not\s+a\s+reaction|table.*book.*earth|same\s+object|different\s+objects)", full):
                return "ch5_s6b"
            return "ch5_s6a"
        if _rx(r"(free-?body\s+diagram|fbd)", stem):
            return "ch5_s6b"
        if _rx(r"(weight|w\s*=\s*mg|f_g\s*=\s*mg|gravitational\s+force|moon|mars|planet|newton.*pound|mass\s+of\s+.*on\s+(?:the\s+)?(?:moon|earth|mars))", stem):
            return "ch5_s5"
        if _rx(r"(first\s+law|inertial\s+(?:frame|reference)|net\s+force\s+is\s+zero|zero\s+net\s+force|equilibrium|constant\s+velocity|no\s+force\s+acts|unbalanced)", stem):
            return "ch5_s2"
        if _rx(r"(inertia|property\s+of\s+matter|measure\s+of\s+inertia|resist(?:s|ance)?\s+(?:a\s+)?change\s+in\s+(?:its\s+)?(?:motion|velocity)|more\s+massive.*harder)", full):
            return "ch5_s3"
        if _rx(r"(double[sd]?|triple[sd]?|halve[sd]?|twice|half|ratio\s+of|same\s+force|f_1.*f_2|a_1.*a_2|m_1.*m_2|m_2/m_1|scaling|becomes?\s+2|becomes?\s+4|increased\s+by\s+a\s+factor)", stem):
            return "ch5_s4b"
        if _rx(r"(concept\s+of\s+force|spring\s+scale|contact\s+force|field\s+force|fundamental\s+force|si\s+unit\s+of\s+force|1\s+n\s*=|kg\\cdot\s*m/s\^2)", full):
            return "ch5_s1"
        return "ch5_s4a"

    if skill_id == "S5.4":
        # ch5_s9: Frictionless Inclines and Contact Blocks
        # ch5_s10: Atwood Machine and Pulley Systems
        if _rx(r"(atwood|pulley|suspended|hanging|cord|rope|string|connected\s+by\s+a\s+(?:light|massless|string|rope|cord)|massless\s+string|tension)", full):
            return "ch5_s10"
        return "ch5_s9"

    if skill_id == "S5.5":
        # ch5_s11a: Static Friction and Onset of Slipping
        # ch5_s11b: Kinetic Friction and Angled Force Effects
        # ch5_s12: Friction Applications and Rough Inclines
        if _rx(r"(incline|inclined\s+plane|ramp|slope|wedge|angle\s+.*horizontal|hill|roof.*slides?|sliding\s+down\s+a\s+rough)", stem):
            return "ch5_s12"
        if _rx(r"(static\s+friction|\\mu_s|at\s+rest|about\s+to\s+(?:move|slip|slide)|just\s+(?:starts?|begins?)\s+to\s+(?:move|slip|slide)|impending|maximum\s+static|f_\{?s,\\text\{?max\}?\}?|doesn't\s+move|does\s+not\s+move|remains?\s+at\s+rest|minimum\s+force\s+to\s+(?:move|start|hold)|coefficient\s+of\s+static|without\s+slipping)", full):
            return "ch5_s11a"
        return "ch5_s11b"

    # --- Chapter 6 ---
    if skill_id == "S6.1":
        # ch6_s1: Force Causing Centripetal Acceleration
        # ch6_s2: Horizontal String-Tethered Circular Motion
        # ch6_s3: The Conical Pendulum
        # ch6_s4: Flat Curves and Static Friction
        # ch6_s5: The Banked Exit Ramp
        if _rx(r"(conical\s+pendulum|cone|makes?\s+an\s+angle.*vertical.*circle)", full):
            return "ch6_s3"
        if _rx(r"(bank(?:ed)?|exit\s+ramp|tilted\s+road|inclined\s+curve|race\s+track.*angle)", full):
            return "ch6_s5"
        if _rx(r"(flat\s+(?:curve|road|track|turn)|unbanked|car.*(?:curve|turn|circle|roundabout|corner)|highway\s+curve|level\s+curve|friction.*curve|coin.*turntable|turntable|record\s+player|static\s+friction.*circular|road.*radius|\\mu_s.*v|v\s*=\s*\\sqrt\{\\mu)", full):
            return "ch6_s4"
        if _rx(r"(string|cord|rope|wire|tether|tension|whirl|swung|horizontal\s+circle.*mass|ball.*tied|stone.*attached|rock.*attached|puck.*table)", full):
            return "ch6_s2"
        return "ch6_s1"

    # --- Chapter 7 ---
    if skill_id == "S7.1":
        # ch7_s1: Work Done by a Constant Force
        # ch7_s2: Sign of Work and Zero-Work Cases
        # ch7_s3: The Scalar (Dot) Product of Two Vectors
        if _rx(r"(dot\s+product|scalar\s+product|\\cdot|\\hat\{?[ijk]\}?|angle\s+between\s+(?:the\s+)?(?:two\s+)?vectors|two\s+vectors.*perpendicular)", full):
            return "ch7_s3"
        if _rx(r"(zero\s+work|no\s+work|work\s+done\s+is\s+zero|negative\s+work|positive\s+work|sign\s+of\s+(?:the\s+)?work|waiter|carrying\s+a\s+bag|normal\s+force.*work|perpendicular\s+to\s+(?:the\s+)?displacement|does\s+no\s+work|centripetal\s+force.*work|circular\s+path.*work)", full):
            return "ch7_s2"
        return "ch7_s1"

    if skill_id == "S7.2":
        # ch7_s4: Work Done by a Varying Force and Area Under the Curve
        # ch7_s5: Hooke's Law and Work Done by a Spring
        if _rx(r"(spring|hooke|force\s+constant|spring\s+constant|\bk\s*=|compress(?:ed|es|ion)?|stretch(?:ed|es)?|\\frac\{?1\}?\{?2\}?kx\^2|equilibrium\s+position.*x\s*=)", full):
            return "ch7_s5"
        return "ch7_s4"

    if skill_id == "S7.3":
        # ch7_s6: Kinetic Energy and the Work–Kinetic Energy Theorem
        # ch7_s7a: Nonisolated Systems and Energy Transfer Mechanisms
        # ch7_s7b: System Boundary: Isolated vs. Nonisolated
        # ch7_s8: Situations Involving Kinetic Friction
        if _rx(r"(nonisolated|isolated\s+system|system\s+boundary|energy\s+transfer\s+mechanism|heat|radiation|electrical\s+transmission|matter\s+transfer|mechanical\s+waves|internal\s+energy\s+transfer|environment|t_\{?mt\}?|q\s*\+\s*w)", full):
            if _rx(r"(isolated|boundary|choose\s+(?:the\s+)?system|which\s+system|includes?\s+earth)", full):
                return "ch7_s7b"
            return "ch7_s7a"
        if _rx(r"(friction|rough|f_k|\\mu_k|skid|braking|stops?\s+(?:in|after)\s+(?:a\s+distance|\d)|internal\s+energy|\\Delta\s*e_\{?int\}?)", full):
            return "ch7_s8"
        return "ch7_s6"

    if skill_id == "S7.4":
        # ch7_s9: Average and Instantaneous Power
        # ch7_s10: Power Units and Elevator Applications
        if _rx(r"(elevator|lift|horsepower|\bhp\b|kwh|kilowatt-?hour|746|unit\s+of\s+power|watt|energy\s+unit|hoist|crane|pump.*water|raises?\s+a\s+.*constant\s+speed)", full):
            return "ch7_s10"
        return "ch7_s9"

    # --- Chapter 8 ---
    if skill_id == "S8.1":
        # ch8_s1a: Gravitational Potential Energy and Reference Level
        # ch8_s1b: Defining the Object–Earth System
        # ch8_s2: Conservation of Mechanical Energy
        # ch8_s3: Direction-Independent Speed and Pendulum Motion
        # ch8_s4: Elastic Potential Energy
        if _rx(r"(spring|elastic\s+potential|compressed\s+spring|stretched\s+spring|spring\s+constant|1/2\s*kx\^2|\\frac\{?1\}?\{?2\}?kx\^2|launches?\s+.*spring|block-?spring)", full):
            return "ch8_s4"
        if _rx(r"(pendulum|swing|tarzan|direction-?independent|regardless\s+of\s+(?:the\s+)?(?:angle|direction|path)|three\s+(?:identical\s+)?balls?\s+thrown|same\s+speed.*different\s+angles?|track\s+a.*track\s+b|different\s+paths?.*frictionless|roller\s+coaster.*speed|slide.*frictionless.*speed)", full):
            return "ch8_s3"
        if _rx(r"(object-?earth|earth\s+system|book-?earth|choice\s+of\s+system|potential\s+energy\s+belongs\s+to|isolated\s+system.*earth)", full):
            return "ch8_s1b"
        if _rx(r"(reference\s+level|zero\s+(?:level|configuration)|y\s*=\s*0|only\s+gravitational\s+potential|change\s+in\s+(?:gravitational\s+)?potential\s+energy|\\Delta\s*u_g|u_g\s*=\s*mgy|calculate\s+the\s+potential\s+energy|what\s+is\s+(?:its|the)\s+gravitational\s+potential)", full) and not _rx(r"(speed|velocity|kinetic|k_f|v_f)", full):
            return "ch8_s1a"
        return "ch8_s2"

    if skill_id == "S8.2":
        # ch8_s5: Conservative and Nonconservative Forces
        # ch8_s6: Changes in Mechanical Energy for Nonconservative Forces
        # ch8_s7: Curved Tracks and Block–Spring Systems with Friction
        if _rx(r"(spring|curved|loop|bowl|quarter-?circle|hemisphere|track|ramp.*rough|rough.*ramp|hill.*friction|incline.*friction|block-?spring.*friction)", full):
            return "ch8_s7"
        if _rx(r"(which\s+of\s+the\s+following\s+is\s+(?:a\s+)?(?:non-?)?conservative|closed\s+path|path-?independent|path-?dependent|property\s+of\s+a\s+conservative|definition\s+of\s+conservative|conservative\s+force\s+is)", stem):
            return "ch8_s5"
        return "ch8_s6"

    # --- Chapter 9 ---
    if skill_id == "S9.1":
        # ch9_s1: Linear Momentum and Kinetic Energy
        # ch9_s2: Newton's Second Law and Conservation of Momentum
        # ch9_s3a: Impulse–Momentum Theorem: Same d vs. Same Δt
        # ch9_s3b: Average Force and Contact Time
        if _rx(r"(average\s+force|contact\s+time|f_\{?avg\}?|area\s+under.*f.*t|force-?time|f-t\s+graph|f\s*=\s*j/\\Delta\s*t|ball\s+hits\s+(?:a\s+)?wall|rebounds?\s+.*time|duration\s+of\s+(?:the\s+)?collision|in\s+\d+(?:\.\d+)?\s*(?:ms|s)\b)", full):
            return "ch9_s3b"
        if _rx(r"(impulse|j\s*=|same\s+(?:time|distance|stopping|impulse)|airbag|dashboard|padded|cushion|bent\s+knees|change\s+in\s+momentum\s+equals|\\Delta\s*p\s*=\s*j|i\s*=\s*\\Delta\s*p|f\\Delta\s*t)", full):
            return "ch9_s3a"
        if _rx(r"(kinetic\s+energy|k\s*=\s*p\^2|p\^2/\(?2m\)?|same\s+momentum.*kinetic|same\s+kinetic.*momentum|momentum.*double|p\s*=\s*mv\b)", full) and not _rx(r"(impulse|force|wall|conservation|isolated)", full):
            return "ch9_s1"
        if _rx(r"(conservation\s+of\s+(?:linear\s+)?momentum|total\s+momentum|dp/dt|newton's\s+second\s+law|net\s+external\s+force|isolated\s+system|remains?\s+constant)", full):
            return "ch9_s2"
        return "ch9_s1"

    if skill_id == "S9.2":
        # ch9_s4: Recoil and Explosions from Rest
        # ch9_s5: Inelastic and Perfectly Inelastic Collisions
        if _rx(r"(recoil|explod|explosion|break(?:s|ing)?\s+(?:apart|into)|split(?:s|ting)?\s+into|fires?\s+a\s+(?:bullet|shell|cannon|arrow)|archer|rifle|gun|cannon|bullet\s+leaves|push(?:es)?\s+(?:off|each\s+other)|astronaut.*throws?|initially\s+at\s+rest.*moves?)", full):
            return "ch9_s4"
        return "ch9_s5"

    if skill_id == "S9.3":
        # ch9_s6: Elastic Collisions in One Dimension
        # ch9_s7: Special Cases of 1D Elastic Collisions
        if _rx(r"(identical|equal\s+mass|same\s+mass|m_1\s*=\s*m_2|m_1\s*>>|m_2\s*>>|much\s+(?:more\s+massive|heavier|lighter)|stationary\s+heavy|stationary\s+target.*equal|bowling\s+ball.*ping|ping-?pong|wall.*elastic|exchange(?:s|d)?\s+(?:their\s+)?velocit)", full):
            return "ch9_s7"
        return "ch9_s6"

    if skill_id == "S9.4":
        # ch9_s8: Two-Dimensional Collisions
        # ch9_s9: Glancing Elastic Collision of Equal Masses
        if _rx(r"(glancing|equal\s+mass(?:es)?|identical|billiard|pool\s+ball|90\^?\\circ|90°|right\s+angle|perpendicular|\\theta\s*\+\s*\\phi\s*=\s*90|60\^?\\circ.*30\^?\\circ|30\^?\\circ.*60\^?\\circ|37\^?\\circ.*53\^?\\circ)", full):
            return "ch9_s9"
        return "ch9_s8"

    # --- Chapter 10 ---
    if skill_id == "S10.1":
        # ch10_s1: Angular Position, Displacement, and Radians
        # ch10_s2: Angular Velocity, Angular Acceleration, and Right-Hand Rule
        # ch10_s3: Rotational Kinematics with Constant Angular Acceleration
        # ch10_s4a: Angular vs. Tangential Speed on a Rigid Body
        # ch10_s4b: Tangential, Centripetal, and Total Acceleration
        if _rx(r"(tangential\s+acceleration|centripetal\s+acceleration|radial\s+acceleration|total\s+acceleration|a_t\s*=|a_r\s*=|a_c\s*=|\\sqrt\{a_t\^2)", full):
            return "ch10_s4b"
        if _rx(r"(tangential\s+speed|linear\s+speed|v\s*=\s*(?:r\\omega|\\omega\s*r)|same\s+angular\s+speed.*(?:linear|tangential)|rim|bug\s+on\s+a|coin\s+on\s+a|two\s+points?\s+on\s+a\s+(?:rotating|rigid)|distance\s+r\s+from\s+(?:the\s+)?(?:axis|center).*speed)", full):
            return "ch10_s4a"
        if _rx(r"(constant\s+angular\s+acceleration|\\omega_f\s*=|\\omega\^2|\\theta\s*=\s*\\omega_i|revolutions?\s+(?:in|before|after)|starts?\s+from\s+rest.*angular|comes?\s+to\s+rest.*angular|decelerates?\s+at.*rad/s\^2|slows?\s+down.*rad/s\^2|number\s+of\s+revolutions|uniformly\s+accelerated)", full):
            return "ch10_s3"
        if _rx(r"(right-?hand\s+rule|direction\s+of\s+(?:the\s+)?(?:angular\s+velocity|angular\s+acceleration|\\omega|\\alpha)|\\theta\(t\)|\\omega\(t\)|d\\theta/dt|d\\omega/dt|average\s+angular|instantaneous\s+angular|clockwise|counterclockwise.*direction)", full):
            return "ch10_s2"
        if _rx(r"(arc\s+length|s\s*=\s*r\\theta|convert.*rad|radians?|angular\s+position|angular\s+displacement)", full):
            return "ch10_s1"
        return "ch10_s3"

    if skill_id == "S10.2":
        # ch10_s5: Rotational Kinetic Energy and Moment of Inertia
        # ch10_s6: Moments of Inertia of Homogeneous Rigid Objects
        # ch10_s7: The Parallel-Axis Theorem
        if _rx(r"(parallel-?axis|i\s*=\s*i_\{?cm\}?\s*\+\s*md\^2|i_\{?cm\}?|shifted\s+axis|distance\s+d\s+from\s+(?:the\s+)?center\s+of\s+mass|axis\s+passing\s+through\s+(?:one|an)\s+end|rim\s+of\s+a\s+disk|tangent\s+to)", full):
            return "ch10_s7"
        if _rx(r"(rotational\s+kinetic\s+energy|k_r\s*=|1/2\s*i\\omega\^2|\\frac\{?1\}?\{?2\}?i\\omega\^2|kinetic\s+energy\s+of\s+(?:a\s+)?rotating)", full):
            return "ch10_s5"
        if _rx(r"(homogeneous|solid\s+(?:cylinder|disk|sphere)|hollow|hoop|thin\s+rod|uniform\s+rod|rectangular\s+plate|spherical\s+shell|which\s+object\s+has\s+the\s+(?:largest|greatest|smallest|least)\s+moment)", full):
            return "ch10_s6"
        return "ch10_s5"

    if skill_id == "S10.3":
        # ch10_s8: Torque and Moment Arm
        # ch10_s9: Net Torque and Sign Convention
        if _rx(r"(net\s+torque|total\s+torque|sum\s+of\s+(?:the\s+)?torques|\\sum\\tau|two\s+forces|three\s+forces|clockwise.*counterclockwise|counterclockwise.*clockwise|cancels?|balance|equilibrium|seesaw|meter\s*stick|pivot.*two)", full):
            return "ch10_s9"
        return "ch10_s8"

    if skill_id == "S10.4":
        # ch10_s10: Torque and Angular Acceleration
        # ch10_s11: Work, Power, and Energy in Rotational Motion
        if _rx(r"(work\s+(?:done)?\s+(?:by|on|in\s+rotat)|power|watt|rotational\s+kinetic\s+energy|\\tau\\theta|\\tau\\omega|work-?kinetic\s+energy\s+theorem|change\s+in\s+rotational\s+kinetic|falling\s+mass.*pulley.*speed|conservation\s+of\s+energy.*pulley|starts?\s+from\s+rest.*height\s+h.*speed)", full):
            return "ch10_s11"
        return "ch10_s10"

    raise ValueError(f"Unhandled multi-step skill_id: {skill_id}")


def classify_all_questions(
    phys_data: dict[str, Any],
    chapters_data: list[dict[str, Any]],
) -> tuple[dict[str, str], dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    """Return (assignments, step_stats, chapter_stats)."""
    questions = phys_data["questions"]
    exams = phys_data["exams"]
    total_exams = len(exams)
    total_finals = sum(1 for e in exams if e["examType"] == "final")

    # Build step lookup structures
    steps_by_id: dict[str, dict[str, Any]] = {}
    steps_by_skill: dict[str, list[str]] = defaultdict(list)
    linked_anchor: dict[str, str] = {}
    step_to_chapter: dict[str, str] = {}

    for ch in chapters_data:
        cid = ch["chapterId"]
        for s in ch["steps"]:
            sid = s["id"]
            steps_by_id[sid] = s
            step_to_chapter[sid] = cid
            steps_by_skill[s["skillId"]].append(sid)
            for qid in s.get("linkedQuestionIds", []):
                linked_anchor[qid] = sid

    overrides: dict[str, str] = {}
    if OVERRIDES_PATH.is_file():
        raw_ov = load_json(OVERRIDES_PATH, {})
        if isinstance(raw_ov, dict):
            overrides = {str(k): str(v) for k, v in raw_ov.items()}

    # Compute honest chapter coverage denominators: max_chapter_in_exam >= k
    exam_types: dict[str, str] = {}
    exam_recent: dict[str, bool] = {}
    for e in exams:
        exam_types[e["id"]] = e["examType"]
        exam_recent[e["id"]] = bool(e.get("isRecent"))

    exam_max_ch: dict[str, int] = defaultdict(int)
    for q in questions:
        chn = int(q["chapterId"][2:])
        if chn > exam_max_ch[q["examId"]]:
            exam_max_ch[q["examId"]] = chn

    chapter_finals_map: dict[str, int] = {}
    recent_chapter_finals_map: dict[str, int] = {}
    for i in range(1, 11):
        cid = f"ch{i}"
        chapter_finals_map[cid] = sum(
            1 for eid, et in exam_types.items() if et == "final" and exam_max_ch[eid] >= i
        )
        recent_chapter_finals_map[cid] = sum(
            1
            for eid, et in exam_types.items()
            if et == "final" and exam_recent[eid] and exam_max_ch[eid] >= i
        )

    # Assign every question to exactly one stepId
    assignments: dict[str, str] = {}
    for q in questions:
        qid = q["id"]
        sk = q["skillId"]
        candidates = steps_by_skill.get(sk, [])
        if not candidates:
            raise ValueError(f"No LessonStep found for skillId={sk} (question {qid})")

        if qid in overrides:
            chosen = overrides[qid]
        elif qid in linked_anchor:
            chosen = linked_anchor[qid]
        elif len(candidates) == 1:
            chosen = candidates[0]
        else:
            chosen = _classify_multistep_skill(sk, q)

        if chosen not in steps_by_id:
            raise ValueError(f"Invalid stepId '{chosen}' assigned to {qid}")
        if step_to_chapter[chosen] != q["chapterId"]:
            raise ValueError(
                f"Cross-chapter step assignment for {qid}: step={chosen} ({step_to_chapter[chosen]}) != q.chapterId ({q['chapterId']})"
            )
        assignments[qid] = chosen

    # Compute skill-level final probability for conceptual step context
    sk_distinct_finals: dict[str, set[str]] = defaultdict(set)
    sk_chapter: dict[str, str] = {}
    for q in questions:
        sk_chapter[q["skillId"]] = q["chapterId"]
        if q["isFinal"]:
            sk_distinct_finals[q["skillId"]].add(q["examId"])

    skill_final_prob: dict[str, int] = {}
    for sk_id, step_ids in steps_by_skill.items():
        cid = step_to_chapter[step_ids[0]]
        cf = chapter_finals_map[cid]
        df = len(sk_distinct_finals.get(sk_id, set()))
        skill_final_prob[sk_id] = round(100 * df / cf) if cf > 0 else 0

    # Aggregate step-level stats
    qs_by_step: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for q in questions:
        qs_by_step[assignments[q["id"]]].append(q)

    step_stats: dict[str, dict[str, Any]] = {}
    for sid, s_obj in steps_by_id.items():
        cid = step_to_chapter[sid]
        sk = s_obj["skillId"]
        qlist = qs_by_step.get(sid, [])
        all_exams = {q["examId"] for q in qlist}
        mid1_q = sum(1 for q in qlist if q["examType"] == "mid1")
        mid2_q = sum(1 for q in qlist if q["examType"] == "mid2")
        final_q = sum(1 for q in qlist if q["isFinal"])
        final_exams = {q["examId"] for q in qlist if q["isFinal"]}
        recent_final_exams = {q["examId"] for q in qlist if q["isFinal"] and q.get("isRecent")}
        cf = chapter_finals_map[cid]
        rcf = recent_chapter_finals_map[cid]
        step_stats[sid] = {
            "totalQuestions": len(qlist),
            "allExamsCount": len(all_exams),
            "totalExams": total_exams,
            "allExamsRatePct": round(100 * len(all_exams) / total_exams) if total_exams > 0 else 0,
            "mid1Questions": mid1_q,
            "mid2Questions": mid2_q,
            "finalQuestions": final_q,
            "distinctFinals": len(final_exams),
            "chapterFinals": cf,
            "totalFinals": total_finals,
            "finalProbabilityPct": round(100 * len(final_exams) / cf) if cf > 0 else 0,
            "recentFinalsCount": len(recent_final_exams),
            "recentChapterFinals": rcf,
            "skillFinalProbabilityPct": skill_final_prob.get(sk, 0),
        }

    # Aggregate chapter-level stats
    qs_by_ch: dict[str, list[dict[str, Any]]] = defaultdict(list)
    for q in questions:
        qs_by_ch[q["chapterId"]].append(q)

    chapter_stats: dict[str, dict[str, Any]] = {}
    for ch in chapters_data:
        cid = ch["chapterId"]
        qlist = qs_by_ch.get(cid, [])
        all_exams = {q["examId"] for q in qlist}
        final_q = sum(1 for q in qlist if q["isFinal"])
        final_exams = {q["examId"] for q in qlist if q["isFinal"]}
        cf = chapter_finals_map[cid]
        chapter_stats[cid] = {
            "totalQuestions": len(qlist),
            "allExamsCount": len(all_exams),
            "totalExams": total_exams,
            "allExamsRatePct": round(100 * len(all_exams) / total_exams) if total_exams > 0 else 0,
            "finalQuestions": final_q,
            "distinctFinals": len(final_exams),
            "chapterFinals": cf,
            "finalProbabilityPct": round(100 * len(final_exams) / cf) if cf > 0 else 0,
            "avgFinalQuestions": round(final_q / cf, 1) if cf > 0 else 0.0,
        }

    # Invariant assertion
    total_assigned = sum(st["totalQuestions"] for st in step_stats.values())
    assert total_assigned == len(questions), f"Expected {len(questions)} assigned, got {total_assigned}"
    return assignments, step_stats, chapter_stats


def _load_chapters() -> list[dict[str, Any]]:
    out = []
    for cid in EXPECTED_CHAPTERS:
        out.append(load_json(LESSONS_DIR / f"{cid}.json"))
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--audit", action="store_true", help="Print full 97-step distribution & sample stems")
    ap.add_argument("--samples", type=int, default=0, help="Show up to N sample stems per step in audit mode")
    args = ap.parse_args()

    phys_data = load_json(PHYS_DATA_PATH)
    chapters_data = _load_chapters()
    assignments, step_stats, chapter_stats = classify_all_questions(phys_data, chapters_data)

    if args.audit:
        q_by_id = {q["id"]: q for q in phys_data["questions"]}
        qs_by_step: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for qid, sid in assignments.items():
            qs_by_step[sid].append(q_by_id[qid])

        print("=== CHAPTER SUMMARY ===")
        for ch in chapters_data:
            cid = ch["chapterId"]
            cs = chapter_stats[cid]
            print(
                f"  {cid:4s}: Qs={cs['totalQuestions']:3d} | allExams={cs['allExamsCount']:2d}/{cs['totalExams']} ({cs['allExamsRatePct']:2d}%) | "
                f"finalProb={cs['finalProbabilityPct']:3d}% ({cs['distinctFinals']:2d}/{cs['chapterFinals']:2d}) | avgFinal={cs['avgFinalQuestions']} q/final"
            )

        print("\n=== 97 STEP DISTRIBUTION ===")
        zero_steps = []
        over80_skills = []
        for ch in chapters_data:
            sk_groups: dict[str, list[dict[str, Any]]] = defaultdict(list)
            print(f"\n[{ch['chapterId']}]")
            for s in ch["steps"]:
                sid = s["id"]
                st = step_stats[sid]
                sk_groups[s["skillId"]].append((sid, st["totalQuestions"]))
                if st["totalQuestions"] == 0:
                    zero_steps.append(sid)
                print(
                    f"  {sid:8s} ({s['skillId']:5s}): Q={st['totalQuestions']:2d} "
                    f"(M1={st['mid1Questions']:2d}, M2={st['mid2Questions']:2d}, F={st['finalQuestions']:2d}) | "
                    f"exams={st['allExamsCount']:2d}/{st['totalExams']} ({st['allExamsRatePct']:2d}%) | "
                    f"final={st['distinctFinals']:2d}/{st['chapterFinals']:2d} ({st['finalProbabilityPct']:3d}%) | "
                    f"rec={st['recentFinalsCount']}/{st['recentChapterFinals']} | {s['titleEn'][:45]}"
                )
                if args.samples > 0:
                    for sq in qs_by_step[sid][: args.samples]:
                        clean_stem = " ".join(sq["stem"].split())[:95]
                        print(f"      · {sq['id']:22s}: {clean_stem}")
            for sk, items in sk_groups.items():
                if len(items) > 1:
                    tot = sum(c for _, c in items)
                    if tot >= 10:
                        mx_id, mx_c = max(items, key=lambda x: x[1])
                        if mx_c / tot > 0.80:
                            over80_skills.append((sk, mx_id, mx_c, tot))

        print(f"\nTotal assigned: {sum(st['totalQuestions'] for st in step_stats.values())}/{len(phys_data['questions'])}")
        print(f"Zero-question steps ({len(zero_steps)}): {zero_steps}")
        print(f"Multi-step skills >80% in one step ({len(over80_skills)}): {over80_skills}")
        return

    payload = {
        "totalQuestions": len(assignments),
        "totalSteps": len(step_stats),
        "assignments": dict(sorted(assignments.items())),
        "countsByStep": dict(sorted(Counter(assignments.values()).items())),
    }
    atomic_write_json(OUT_PATH, payload)
    print(f"[07_classify_ideas] WROTE {OUT_PATH} | questions={len(assignments)} steps={len(step_stats)}")


if __name__ == "__main__":
    main()
