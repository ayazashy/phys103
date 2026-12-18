#!/usr/bin/env python3
"""Classify all verified PHYS 103 questions into official 1448 skills (S1.1..S10.4) & audit accuracy."""

import argparse
import re
from collections import Counter, defaultdict

from config import (
    MANIFEST_PATH,
    PIPELINE_DIR,
    VERIFIED_PATH,
    atomic_write_json,
    atomic_write_text,
    load_json,
    term_sort_key,
)
from skills_taxonomy import CHAPTER_MAP, OFFICIAL_CHAPTERS, SKILL_MAP, SKILLS_CATALOG

CLASSIFIED_PATH = PIPELINE_DIR / "classified_questions.json"
OVERRIDES_PATH = PIPELINE_DIR / "skill_overrides.json"
SKILLS_ANALYSIS_PATH = PIPELINE_DIR / "SKILLS_ANALYSIS.md"


def _has(text: str, *patterns: str) -> bool:
    for p in patterns:
        if re.search(p, text, re.I):
            return True
    return False


def classify_question(q: dict, overrides: dict[str, str]) -> tuple[str, str, str]:
    """Return (skill_id, confidence, rule_reason) for a verified question."""
    qid = q["id"]
    if qid in overrides:
        sid = overrides[qid]
        assert sid in SKILL_MAP, f"Invalid override skill {sid} for {qid}"
        return sid, "override", "manual_override"

    stem = q.get("stem", "")
    opts_txt = " ".join(o.get("text", "") for o in q.get("options", []))
    full = f"{stem} || {opts_txt}"
    s_low = stem.lower()
    o_low = opts_txt.lower()
    f_low = full.lower()
    ex_type = q.get("examType", "final")

    # 1. Dimensional Analysis & SI Basic Quantities (Ch. 1: S1.1)
    # Caution: never match "one-dimensional"/"two-dimensional" OR rotational inertia "ML^2" options!
    if _has(
        s_low,
        r"\bdimensional analysis\b",
        r"\bdimensionally\b",
        r"\bdimensions? of\b|\bdimensions? as\b|\bsame dimensions?\b|\bhas dimensions?\b|\bthe dimension of\b",
        r"\bml\s*t\b|\bmlt\b",
        r"\bsame units as\b|\bmust be the units of\b|\bfundamental si unit|\bsi unit\b",
        r"\bderived quantity\b|\b(?:fundamental|basic) quantities\b|\bcontains all three basic dimensions\b",
        r"depends only on.*pendulum",
        r"related to acceleration.*expression",
        r"x\s*=\s*a\s*t\^?3\s*\+\s*b\s*t\^?2",
        r"x\s*=\s*a\s*t\^?2\s*\+\s*b\s*t",
        r"x\s*=\s*c_1\s*t|\bv\^?2\s*=\s*.*\bp\b.*a\^",
        r"x\s*=\s*\\frac\{1\}\{2\}at\^2\s*\+\s*bt\^3",
        r"v\s*=\s*2bt\s*\+\s*crh|v_f\s*=\s*av_i\s*\+\s*bt|a\s*=\s*k\s*\*?\s*b\s*\*?\s*d",
    ) or _has(o_low, r"\bml\s*\^?\s*t|\bmlt|\bml\^2\s*t\^|\bm\s*l\^?\-?\d\s*/?\s*t"):
        return "S1.1", "high", "dimensions_si"

    # 2. Power units / Mechanical Power (Ch. 7.8: S7.4)
    if _has(s_low, r"\bkilo-?watt-?hour\b|\bkwh\b"):
        return "S7.4", "high", "kwh_power_unit"
    if _has(
        s_low,
        r"\bpower\b",
        r"\bhorsepower\b",
        r"\baverage power\b|\binstantaneous power\b",
        r"\bwatt(?:s)?\b",
        r"\bhow much energy\b.*watt|\belectric.*light.*bulb|\bpower of a\b",
    ) or _has(o_low, r"\bhp\b|\bkw\b"):
        return "S7.4", "high", "mechanical_power"

    # 3. Unit Conversions (Ch. 1: S1.2)
    if _has(
        s_low,
        r"\bconvert\b|\bconversion\b",
        r"3\.281\s*ft|39\.37\s*in",
        r"\bgallon|liter|litre|pint|acre|furlong|fortnight|parsecs|light[- ]year\b",
        r"150\s*mi|miles?\s+into\s+kilometers?|number of kilometers between",
        r"\bg/cm\^?3.*kg/m\^?3|\bkg/m\^?3.*g/cm\^?3",
        r"surface area in square meters",
        r"speed limit.*m/s|m/s.*speed limit|km/h\s*(?:=|into|to)\s*.*m/s",
        r"\bmicroseconds?\b|\bnanoseconds?\b|\bpicoseconds?\b|\bmegameters?\b|\bfemtometers?\b",
        r"\bdensity of\b.*kg/m|\bmass of.*aluminum|solid.*sphere.*density",
    ) and not _has(s_low, r"\bfriction|\bmomentum|\bforce\b"):
        return "S1.2", "high", "unit_conversion"

    # 4. Potential Energy Function F = -dU/dx (Ch. 8: S8.3)
    if _has(
        f_low,
        r"potential energy function",
        r"\bu\(x\)|du\s*\(?x?\)?\s*/\s*dx",
        r"conservative force.*associated with",
        r"graph of potential energy",
    ):
        return "S8.3", "high", "potential_energy_function"

    # 5. Circular Dynamics (Ch. 6) — checked BEFORE Ch. 10 Rotation
    if _has(
        s_low,
        r"\bloop-?the-?loop\b",
        r"\bvertical circle\b|\bvertical circular\b|\bvertical loop\b",
        r"\bferris wheel\b",
        r"\bcircular dip\b|\bpasses over a hill|\bover the top of a hill",
        r"\blowest point\b.*(?:pilot|apparent weight|tension|normal)|\bhighest point\b.*(?:circle|normal|tension)",
        r"\bswing\b.*bottom.*radius|\btarzan\b",
    ):
        return "S6.2", "high", "vertical_circular_dynamics"

    if _has(
        s_low,
        r"\bbanked\b|\bunbanked\b|\bc[ao]n(?:on)?ical pendulum\b",
        r"\bsplit curved highway\b|\bcurved highway\b|\bflat.*curve\b|\blevel.*curve\b|\blevel road\b.*curve|\bcircular curve\b|\bnegotiates a curve\b|\bskid(?:ding)?\b.*curve",
        r"\bcentripetal force\b",
        r"\bcoin\b.*rotat|\brotat(?:ing)? table\b.*coin",
        r"\bamusement park ride\b|\bcylindrical rotor\b",
        r"\bwhirl(?:ed|s|ing)?\b.*(?:circle|horizontal)|\btethers?\b",
        r"\brotates in a circular motion\b.*horizontal|\bfreeze.*circle|\bpuck\b.*circle|\bhorizontal frictionless table\b.*string",
        r"\bresultant force\b.*(?:curve|circle|circular)|\bforce of static friction\b.*circle",
    ):
        return "S6.1", "high", "circular_dynamics_horizontal"

    # 6. Rotational Kinematics, Inertia, Torque & Dynamics (Ch. 10)
    is_rot_domain = not _has(s_low, r"(?:neglecting|ignoring)[^\n]*rotational motion") and _has(
        s_low,
        r"\btorque\b",
        r"\bseesaw|\bsee-saw|ارجوحة|أرجوحة|ارجوحه",
        r"\bwrench\b|\bscrewdriver\b|\bscrew driver\b|\bstubborn screw\b|\btight screw\b|\bopening the door\b|\bdoor.*hinge\b",
        r"\bpivot(?:ed)?\b|\bfulcrum\b|\baxle\b",
        r"\bmoment of inertia\b|\brotational inertia\b",
        r"\bangular momentum\b",
        r"\bangular velocity\b|\bangular speed\b|\bangular acceleration\b|\brad/s\^?2|\brad/s\b",
        r"\brotat(?:e|es|ing|ion|ional)\b",
        r"\bgrinding wheel\b|\bmerry-go-round\b|\bphonograph\b|\bflywheel\b|\buniform rod\b|\brigid body\b|\bsolid cylinder\b|\brotating disk\b|\bfan\b.*radius",
        r"\bwheel\b.*(?:rotat|angular|rad|rev)",
        r"\brev/min\b.*(?:wheel|disk|fan|cylinder|rotate|rotates)|\bfastened together.*rotation axis",
    )
    if is_rot_domain:
        if ex_type == "mid1" and _has(s_low, r"\brev/min\b|\bperiod\b|\bcentripetal\b") and not _has(s_low, r"angular|torque|inertia"):
            return "S4.3", "high", "mid1_ucm_rev_min"
        if _has(s_low, r"\btorque\b|\bseesaw|أرجوحة|ارجوحة|ارجوحه|\bwrench\b|\bscrewdriver\b|\bscrew driver\b|\btight screw\b|\bstubborn screw\b|\bfulcrum\b|\bopening the door\b|\bhinge\b") and not _has(s_low, r"angular acceleration|\bi\s*=.*mr|rotational kinetic|solid cylinder.*mass"):
            return "S10.3", "high", "torque_and_balance"
        if _has(s_low, r"\bangular acceleration\b|\bwork required\b.*rotat|\bwork\b.*\bflywheel|\bwork is done in accelerating a fan|\bcable is wrapped around a solid cylinder|\bpivoted.*rod.*angular|\bf\s*=\s*.*theta.*rod|\bangular momentum.*rotat"):
            if not _has(s_low, r"\btorque\b|\bwork\b|\bpower\b|\bmass\b|\bmoment of inertia\b|\bkinetic energy\b|\bforce\b") and _has(s_low, r"\bangular velocity\b|\bangular speed\b|\brad/s\b|\brevolution"):
                return "S10.1", "high", "rotational_kinematics"
            return "S10.4", "high", "rotational_dynamics_work"
        if _has(s_low, r"\bmoment of inertia\b|\brotational kinetic energy\b|\bangular momentum\b|\bfastened together.*rotation axis|\bsame angular momentum"):
            return "S10.2", "high", "inertia_rotational_ke"
        return "S10.1", "high", "rotational_kinematics"

    # 7. Linear Momentum, Impulse & Collisions (Ch. 9)
    # Guard against projectile bullets/rifles/cannons ("aimed horizontally", "launched", "cliff", "maximum height")
    is_projectile_gun = _has(s_low, r"\baimed horizontally\b|\bfired at an angle\b|\bangle of \d+.*horizontal|\bmaximum height\b.*cannon|\bcannon ball\b.*angle|\bcannon ball\b.*target|\btarget.*100\s*m away")
    if not is_projectile_gun and _has(
        f_low,
        r"\bimpulse\b|\bimpact acting on\b",
        r"\bmoment(?:um|a)\b",
        r"\bcollid(?:e|es|ed|ing)\b|\bcollision\b",
        r"\brecoil\b|\brebound(?:s|ed)?\b|\bexplod(?:e|es|ed)\b|\bexplosion\b|\bsplits into two pieces\b",
        r"\bbullet\b.*(?:block|wood|target|pendulum)|\bpendulum\b.*\bbullet",
        r"\bbilliard\b|\bice skater|\barcher.*ice|\bfish\b.*\bswallows",
        r"\bcanon\b|\bcannon\b.*(?:shell|fire|recoil)|\bgarden hose\b.*(?:discharge rate|water flow)",
        r"\bstick(?:s)? together\b|\bcompletely inelastic|\binelastic|\belastic collision|\btable-tennis\b.*\bbowling ball",
        r"\bairbag\b|\bstrikes a wall\b",
        r"cord initially holding the blocks together is burned|average force required to bring it to rest",
    ):
        if _has(s_low, r"\bwork-?kinetic energy theorem\b.*spring|\bcollides with a spring"):
            return "S7.3", "high", "spring_work_ke_collision"
        if _has(s_low, r"\bexplod|\bexplosion\b|\bsplits into two\b|\bnorth of east|\b2d\b|glance|glancing|angle.*\bafter\b.*collision|\bperpendicular\b.*collision|\by\s*-?\s*direction.*x\s*-?\s*direction"):
            return "S9.4", "high", "2d_collision_explosion"
        if _has(s_low, r"\belastic.*collision|\bbounc(?:e|es|ing) back\b.*bowling|\bhead-on elastic|\bcompletely elastic|\belastically"):
            return "S9.3", "high", "1d_elastic_collision"
        if _has(s_low, r"\brecoil|\binelastic|\bstick(?:s)? together|\bembedded|\bcanon\b|\bcannon\b|\bswallows|\bmerge|\bcoupled|\brailroad car|\bfreight car|\bfired into a stationary\b|cord initially holding the blocks together is burned"):
            return "S9.2", "high", "1d_inelastic_recoil"
        return "S9.1", "high", "impulse_momentum"

    # 8. Ch. 4 Circular Kinematics (4.4 / 4.5) vs Ch. 6 Horizontal curve conceptual
    if _has(s_low, r"\bmakes?\s+a\s+curve\b|\bmoving in a curve\b|\bhorizontal curve road\b|\brough circular path\b"):
        return "S6.1", "high", "circular_curve_road"
    if _has(
        s_low,
        r"\btangential acceleration\b|\btotal acceleration\b.*circle|\bpasses over a rise\b|\balong the curved path\b|\bvector best represents the acceleration\b",
        r"(?:speed increases with time|constant magnitude and changes in direction of the vector velocity).*(?:acceleration|velocity)",
    ):
        return "S4.4", "high", "tangential_radial_accel"
    if _has(s_low, r"\bcentripetal acceleration\b|\buniform circular motion\b|\bu-?turn\b.*radius|\brevolutions? per|\bcomplete[sd]?\b.*\brevolutions?\b.*\bseconds?\b|\brounds a curve\b|\boval racetrack\b|\bcircle\b.*\bradius\b|\bradius\b.*\bcircle\b|\bvelocity is changing while the speed remains constant|\bcircular path\b|\bradial acceleration\b") and not _has(s_low, r"\bwork done\b|\bforce\b|\bweight\b|\btension\b|\bfriction\b|\bmu_s\b|\bbanked\b"):
        return "S4.3", "high", "uniform_circular_kinematics"

    # 9. Potential Energy & Conservation of Energy (Ch. 8)
    if _has(
        s_low,
        r"\bmechanical energy\b.*los[et]|\blose mechanical energy\b|\benergy lost\b|\bloss of mechanical\b|\bchange in mechanical energy\b|\bdissipative\b",
        r"\bnon-?conservative\b|\birregularly curved slide\b|\brough.*track\b.*height|\bmountain slope and the valley\b|\bsled\b.*rough|\bskier\b.*friction|\bheat\b.*friction.*height",
        r"\buse energy methods to determine the force of friction\b|\bcomes to rest.*beneath the surface of the water\b",
        r"\bcompressed.*rough\b.*rest|\brough horizontal surface.*spring.*equilibrium",
    ) or _has(s_low, r"\bconservative force\b|\bconservative if\b") or _has(o_low, r"\bclosed path\b.*zero work"):
        if _has(s_low, r"\bconservative force\b|\bconservative if\b") and not _has(s_low, r"\blos[et]|\bdissipative|\bfriction"):
            return "S8.1", "high", "conservative_force_def"
        return "S8.2", "high", "nonconservative_energy_loss"

    if _has(
        s_low,
        r"\bconservation of energy\b|\bconservation of mechanical energy\b|\bisolated system\b.*conserved",
        r"\bpotential energy\b",
        r"\bwater slides?\b.*height|\bdrop over the same height\b|\bslides down a frictionless curved|\bfrictionless curved slide\b|\bpoint p.*reaches point d.*maximum speed",
        r"\breleased from rest\b.*(?:pendulum|height|ramp|hill|spring.*height|above.*spring|compressed.*upward)",
        r"\bmaximum height\b.*(?:cannon|spring|pendulum|roller|incline)",
        r"\broller coaster\b|\bpendulum\b.*lowest point|\bswing\b.*height",
        r"above a relaxed.*spring|compressed.*leaves the spring",
        r"at what position is its kinetic energy",
        r"initial velocity of.*up a frictionless.*incline.*before coming to rest",
    ) or (ex_type == "mid2" and _has(s_low, r"dropped from a height.*velocity.*height is doubled|high jump.*vertical velocity")):
        return "S8.1", "high", "mechanical_energy_conservation"

    # 10. Work & Energy Transfer (Ch. 7)
    if _has(s_low, r"\bdot product\b|\bscalar\s*(?:\(\s*dot\s*\))?\s*product\b|\\cdot|\bangle between\b.*\\mathbf\{f\}.*\\Delta\s*\\mathbf\{r\}"):
        return "S7.1", "high", "scalar_dot_product"

    if _has(
        f_low,
        r"\bwork done\b|\bhow much work\b|\bfind the work\b|\bnet work\b|\btotal work\b|\bminimum work\b|\bwork the gravitational force\b|\bdoes more work\b|\bpositive work\b|\bequal amounts of work\b|\blifts a\b.*\bbucket\b|\blift the same heavy box\b",
        r"\bf_x\b.*varies|\bvarying force\b|\barea under\b.*graph|\bspring\b.*(?:compress|stretch|work|constant|hooke)",
        r"\bkinetic energy\b|\bkinetic energies\b|\bwork-?kinetic\b|\bwork-?energy\b",
        r"\bdisplacement\s*\\Delta\s*x\b|\bconstant applied horizontal force.*kinetic friction.*speed\b",
    ):
        if _has(s_low, r"\bspring\b|\bhooke\b|\bf_x\s*=|\bf\s*=\s*\(?[0-9.]*\s*x|\bf\s*=\s*2x\s*\+\s*5|\bvaries with\b|\bplot\b|\bf_x\s*\(n\)|\bbowstring\b|\bincreases uniformly from zero"):
            return "S7.2", "high", "varying_force_spring_work"
        if _has(f_low, r"\bkinetic energy\b|\bkinetic energies\b|\bchange in kinetic\b|\bnet work\b|\bwork done.*all the forces|\binitial speed.*final speed.*work|\bwork.*accelerates from rest|\bkick\b.*frozen pond|\bstopping distance\b.*work|\btruck has four times the mass|\bequal amounts of work\b|\bK_t\b.*K_c"):
            return "S7.3", "high", "work_ke_theorem"
        return "S7.1", "high", "constant_force_work"

    # 11. Newton's Laws & Forces (Ch. 5)
    if _has(
        s_low,
        r"\bfriction\b|\bfrictional force\b|\bcoefficient of (?:static|kinetic)|\bmu_s\b|\bmu_k\b|\brough\b.*(?:surface|plane|incline|floor)",
    ):
        return "S5.5", "high", "friction_force"

    if _has(
        s_low,
        r"\belevator\b|\bapparent weight\b|\bscale reads\b|\bnormal force\b|\bweight is \d+.*standing on the ground\b|\bforce the ground exerts\b",
    ):
        if ex_type == "mid1" and _has(s_low, r"\bgraph\b|\bversus time\b|\bv_y\b"):
            return "S2.2", "high", "elevator_motion_graph"
        if _has(s_low, r"drops a stone|falls from an elevator|accident(?:ly|ally) drops"):
            return "S2.4", "high", "free_fall_from_elevator"
        return "S5.2", "high", "elevator_normal_force"

    if _has(
        s_low,
        r"\bsuspended\b|\bhangs from\b|\bin equilibrium\b|\btension in string [12]\b|\btwo ropes\b|\bstrings?\b.*ceiling|\btraffic light\b|\bstoplight\b|\bheld by two ropes\b",
    ) and not _has(s_low, r"\baccelerat|\bpulley|\batwood|\ball surfaces are frictionless\b"):
        return "S5.3", "high", "static_equilibrium_tensions"

    if _has(
        s_low,
        r"\ball surfaces are frictionless\b|\breleased from rest\b.*(?:pulley|system shown|frictionless.*incline)|\b(?:blocks?|boxes?|objects?)\s*(?:[ab].*[ab].*)?(?:are|is)\s*connected\b|\bpulley\b|\batwood\b|\bconnecting string\b|\btension in the (?:string|cord|rope)\b|\bfrictionless\s+[^\n]*inclin(?:ed|e)\b|\bfrictionless (?:horizontal )?(?:surface|floor|table)\b.*(?:force|blocks?|boxes?|tension|pulls?|pushes?|accelerat)",
    ) and not _has(s_low, r"\bramp.*velocity|slides down.*angle.*no friction.*bottom speed"):
        return "S5.4", "high", "incline_pulley_connected"

    if _has(
        f_low,
        r"\binertia\b|\bresist changing its motion\b|\bnewton|\bnet force\b|\bzero net force\b|\bresultant force\b|\bweight of\b|\bmassless\b|\bfree-?body|\bpush(?:es|ing)?\b.*(?:block|box|object)|\bacted on by\b.*force|\bforces? act(?:s|ing)? on\b|\beach force equals\b|\bforce of the stone on the glass\b|\bfly\b.*\bwindshield\b.*\bbus\b|\bdriving force\b|\bforces?\s*\$?f_?\{?1\}?|\bif\s*\$?f\s*=.*\$?m\s*=.*acceleration",
        r"\btwo forces\b.*\\mathbf\{f\}_1|\bundergoes an acceleration given by\b.*force",
    ):
        return "S5.1", "high", "newtons_laws_net_force"

    # 12. 2D Kinematics & Projectiles (Ch. 4)
    if _has(
        s_low,
        r"\bprojectile|\bthrown horizontally\b|\bfired horizontally\b|\bparabolic path\b|\blaunched at an angle\b|\bcliff\b|\bvolcano\b",
        r"\bkick(?:s|ed)?\b.*angle|\bthrows a ball at\b|\bhits a ball\b.*angle|\bball is hit\b.*angle|\brock is projected\b.*angle|\bstream of water\b|\bdirected?.*firefighter|\bhits a tennis ball.*trajectory|\blaunched from ground level\b",
        r"\bmaximum horizontal distance\b|\bhorizontal range\b|\bminimum time of flight\b|\bangle of elevation\b|\bangle.*\d+\s*(?:\^?\\circ|°|degrees?)\b.*(?:horizontal|vertical)",
        r"\bcargo plane\b|\bairplane.*level flight|\bplane\b.*\bdropp?(?:s|ed)?\b|\bhelicopter\b.*\bdrops?\b|\bdrops a package\b|\bmoving to the right.*gun straight upward|\bwindless day.*car moving.*throws|\btrapped on the top of a burning building|\bski jump\b|\bra(?:mp|mp).*leaves.*water|\bcatch it as it comes back down",
        r"\baimed horizontally\b|\bfired at a target\b|\bstrike a target\b|\barrow is shot horizontally\b|\bis shot horizontally\b|\bshoots an arrow horizontally\b",
    ):
        return "S4.2", "high", "projectile_motion"

    if _has(
        s_low,
        r"x\s*-?\s*y\s*\$?\s*plane\b|\$?x\$?-\$?y\$?\s*plane\b|\bmoves in a plane\b|\bmoves in two dimensions\b",
        r"(?:\b[ij]\b|î|\\hat\{i\}|\\mathbf\{i\}).*(?:\b[ij]\b|ĵ|\\hat\{j\}|\\mathbf\{j\}).*(?:acceleration|velocity|motion)|(?:acceleration|velocity).*(?:\b[ij]\b|î|\\hat\{i\}|\\mathbf\{i\}).*(?:\b[ij]\b|ĵ|\\hat\{j\}|\\mathbf\{j\})",
        r"\bposition vector\b|\bvector position\b|\bposition and velocity vectors\b|\bleaves the origin with\b.*velocity|\bstarts from the origin\b.*velocity|\bx\s*=\s*[^.\n]+\band\s+y\s*=|\$x\$\s*and\s*\$y\$\s*coordinates",
        r"relative velocity|\bboat\b.*\briver\b|\bairplane\b.*\bwind\b",
    ):
        return "S4.1", "high", "2d_constant_accel"

    # 13. Vectors (Ch. 3)
    if _has(s_low, r"\bpolar coordinates?\b|\bcartesian coordinates?\b"):
        return "S3.1", "high", "polar_cartesian_coords"

    if _has(s_low, r"\bstraight track\b.*\bruns\b|\baverage speed\b"):
        return "S2.1", "high", "straight_track_avg_speed"

    if _has(s_low, r"\bmaintains a constant acceleration\b.*\bat time\s*2t\b"):
        return "S2.3", "high", "constant_accel_scaling"

    if _has(
        f_low,
        r"\bscalar quantity\b|\bvector quantity\b",
        r"\bresultant vector\b.*sum|\bmagnitude a \+ b|\bmagnitude a - b|\bsum to zero\b|\bfour vectors\b|\bthree vectors\b.*equal length|\bangle between\b.*vector|\bparallel and in the same direction",
    ):
        return "S3.2", "high", "vector_properties_addition"

    if _has(
        f_low,
        r"\bvector|\bdisplacement\b.*(?:north|south|east|west)|\btotal displacement\b|\bconsecutive displacements\b|\beastern|due north|due east|due south|due west|north of east|south of west|south of east|north of west|\bnortheast\b|\bsoutheast\b|\bnorthwest\b|\bsouthwest\b|\bresultant of these three forces\b",
        r"\bx-component\b|\by-component\b|\bmagnitude and direction\b|\bcounterclockwise from\b|\\hat\{i\}|\\mathbf\{i\}|\b\d+\s*i\s*[-−+]\s*\d+\s*j\b|\bi\s*[-−+]\s*\d+\s*j\)\s*units",
        r"\bwalks\b.*\b(?:north|east|south|west|straight lines)\b|\bdriven\b.*\b(?:north|east|south|west)",
    ):
        return "S3.3", "high", "vector_components_resultant"

    # 14. 1D Kinematics (Ch. 2)
    if _has(
        s_low,
        r"\bfree fall\b|\bfreely falling\b|\bdropped\b|\bthrown (?:straight |directly )?(?:up|upwards?|down|downwards?|vertically)|\bbungee\b|\bbal[l]?oon\b.*(?:drop|ris|upward)|\bkangaroo\b.*jump|\btosses a coin\b|\bjumps straight up\b|\bshot straight up\b|\bstanding on a balac?ony|\bbulding\b|\btop of (?:a )?building\b|\bthrows one ball upward",
    ):
        return "S2.4", "high", "free_fall"

    if _has(
        s_low,
        r"\binstantaneous\b|\bdx/dt\b|\bdv/dt\b|\bx\(t\)|\bv\(t\)|position-?time|velocity-?time|velocity versus time|\baccording to the expression\b|\bv_x\s*=|\bx\s*=\s*[-0-9.]*\s*[+\-]\s*\d*\s*t|\bx\s*=\s*[-0-9.]*\s*t",
    ):
        return "S2.2", "high", "1d_derivatives_graphs"

    if _has(
        s_low,
        r"\baverage velocity\b|\baverage speed\b|\btotal distance\b.*average|\bruns at\b.*then|\btravels\s+\d+.*at\s+\d+.*and then|\blaser light travels\b|\bstanding at a distance.*window",
    ):
        return "S2.1", "high", "avg_velocity_speed"

    if _has(
        f_low,
        r"\baccelerat|\bdecelerat|\bbrakes\b|\bslow(?:s|ing)? down\b|\bfrom rest\b|\btakes? off\b|\brunway\b|\buntil it stops\b|\bbefore it stops\b|\bconstant speed\b.*overtake|\bparked\b.*police|\bat a constant velocity\b.*travel",
        r"\bstanding on a balcony\b|\bcar is slowing down\b|\bsame direction as\b.*velocity.*acceleration|\babsence of forces\b",
    ):
        if _has(s_low, r"\babsence of forces\b"):
            return "S5.1", "high", "newtons_first_law_concept"
        return "S2.3", "high", "1d_constant_accel"

    # Specific Conceptual Catchalls by domain
    if ex_type == "mid2" and _has(s_low, r"\bpush an object, initially at rest\b"):
        return "S5.1", "high", "mid2_constant_force_time"
    if _has(f_low, r"\bspeed\b.*direction|\bdirection\b.*speed") and _has(o_low, r"velocity|acceleration"):
        return "S2.3", "medium", "conceptual_kinematics"

    fallback = {"mid1": "S2.3", "mid2": "S5.1", "final": "S9.1"}.get(ex_type, "S1.1")
    return fallback, "low", f"fallback_{ex_type}"


def build_report(classified: list[dict], manifest: dict, audit_lines: list[str]) -> str:
    by_skill = defaultdict(list)
    for q in classified:
        by_skill[q["skillId"]].append(q)

    exams_by_type: dict[str, list[tuple[str, str]]] = defaultdict(list)
    seen_exams = set()
    for q in classified:
        eid = q["examId"]
        if eid not in seen_exams:
            seen_exams.add(eid)
            exams_by_type[q["examType"]].append((q.get("term", ""), eid))
    recent_finals = {eid for _, eid in sorted(exams_by_type["final"], key=lambda x: term_sort_key(x[0], x[1]))[:8]}

    lines = [
        "# PHYS 103 Official 1448 Skills Analysis Report",
        "",
        f"- **Archive:** {manifest.get('total_pdfs')} PDFs | **Verified Questions:** {len(classified)} | **Chapters:** {len(OFFICIAL_CHAPTERS)} (Official 1448 Outline) | **Skills:** {len(SKILLS_CATALOG)}",
        "",
        "## Official 1448 Course Outline Summary",
        "",
        "| Chapter | Title | Scope | Official Sections | Hours | Skills | Mid 1 Qs | Mid 2 Qs | Final Qs | Total Qs |",
        "|---|---|---|---|---|---|---|---|---|---|",
    ]

    for ch in OFFICIAL_CHAPTERS:
        cid = ch["id"]
        c_qs = [q for q in classified if q["chapterId"] == cid]
        sk_cnt = sum(1 for s in SKILLS_CATALOG if s["chapterId"] == cid)
        m1 = sum(1 for q in c_qs if q["examType"] == "mid1")
        m2 = sum(1 for q in c_qs if q["examType"] == "mid2")
        fn = sum(1 for q in c_qs if q["examType"] == "final")
        lines.append(
            f"| {ch['code']} | {ch['titleEn']} | {ch['scope'].upper()} | {ch['sections']} | {ch['hours']} | {sk_cnt} | {m1} | {m2} | {fn} | {len(c_qs)} |"
        )

    lines.extend([
        "",
        "## Skills Ranking by Final Exam Frequency (18 Finals, 8 Recent Finals 1447-2 .. 1442-1)",
        "",
        "| Rank | Skill | Sec | Title | Mid 1 | Mid 2 | Final Qs | Distinct Finals | Recent Finals | Total |",
        "|---|---|---|---|---|---|---|---|---|---|",
    ])

    skill_stats = []
    for sk in SKILLS_CATALOG:
        qs = by_skill[sk["id"]]
        fn_qs = [q for q in qs if q["examType"] == "final"]
        rec_qs = [q for q in fn_qs if q["examId"] in recent_finals]
        skill_stats.append({
            "sk": sk,
            "all": len(qs),
            "m1": sum(1 for q in qs if q["examType"] == "mid1"),
            "m2": sum(1 for q in qs if q["examType"] == "mid2"),
            "fn": len(fn_qs),
            "df": len({q["examId"] for q in fn_qs}),
            "rec": len(rec_qs),
            "drec": len({q["examId"] for q in rec_qs}),
        })

    skill_stats.sort(key=lambda x: (-x["fn"], -x["drec"], -x["df"], -x["all"], x["sk"]["id"]))
    for idx, st in enumerate(skill_stats, 1):
        sk = st["sk"]
        rank_lbl = str(idx) if st["fn"] > 0 else "MID"
        lines.append(
            f"| {rank_lbl} | `{sk['id']}` | {sk['section']} | {sk['titleEn']} | {st['m1']} | {st['m2']} | **{st['fn']}** | {st['df']}/18 | {st['rec']} ({st['drec']}/8) | {st['all']} |"
        )

    if audit_lines:
        lines.extend(["", "## Audit Notes", ""] + audit_lines)

    return "\n".join(lines) + "\n"


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--audit", action="store_true", help="Print cross-scope, low-confidence, and sampled stems")
    args = ap.parse_args()

    verified_data = load_json(VERIFIED_PATH, {})
    manifest = load_json(MANIFEST_PATH, {})
    questions = verified_data.get("questions", [])
    if not questions:
        raise SystemExit("No verified questions found. Run 05_validate.py first.")

    overrides = load_json(OVERRIDES_PATH, {})

    classified = []
    cross_scope = []
    low_conf = []
    reason_counts = Counter()

    for q in questions:
        sid, conf, reason = classify_question(q, overrides)
        sk = SKILL_MAP[sid]
        ch_id = sk["chapterId"]
        ch_scope = CHAPTER_MAP[ch_id]["scope"]
        q_out = {
            **q,
            "chapterId": ch_id,
            "skillId": sid,
            "section": sk["section"],
            "classifyConfidence": conf,
            "classifyRule": reason,
        }
        classified.append(q_out)
        reason_counts[conf] += 1

        if q["examType"] == "mid1" and ch_scope != "mid1":
            cross_scope.append((q["id"], q["examType"], sid, ch_id, q["stem"][:95]))
        elif q["examType"] == "mid2" and ch_scope != "mid2":
            cross_scope.append((q["id"], q["examType"], sid, ch_id, q["stem"][:95]))

        if conf == "low":
            low_conf.append((q["id"], q["examType"], sid, q["stem"][:100]))

    # Check exam-level chapter monotonicity for regression detection
    by_exam = defaultdict(list)
    for q in classified:
        by_exam[q["examId"]].append(q)
    mono_anomalies = []
    for eid, eqs in by_exam.items():
        eqs.sort(key=lambda x: x["qNumber"])
        chs = [int(q["chapterId"][2:]) for q in eqs]
        inversions = sum(1 for i in range(len(chs) - 1) if chs[i] > chs[i + 1])
        if inversions <= max(4, len(chs) // 4):
            for i, q in enumerate(eqs):
                c = chs[i]
                prev_c = chs[i - 1] if i > 0 else c
                next_c = chs[i + 1] if i < len(chs) - 1 else c
                if i > 0 and i < len(chs) - 1 and prev_c <= next_c and not (prev_c <= c <= next_c):
                    mono_anomalies.append((eid, q["qNumber"], f"ch{prev_c}->[ch{c} {q['skillId']}]->ch{next_c}", q["stem"][:70]))

    classified.sort(key=lambda q: (term_sort_key(q.get("term", ""), q["examId"]), q["qNumber"], q["id"]))
    atomic_write_json(CLASSIFIED_PATH, {"count": len(classified), "questions": classified})

    audit_lines = [
        f"- Confidence breakdown: {dict(reason_counts)}",
        f"- Cross-scope questions (Mid1 outside Ch.1-4 or Mid2 outside Ch.5-8): {len(cross_scope)}",
        f"- Low-confidence fallbacks: {len(low_conf)}",
        f"- Exam chapter-sequence monotonicity outliers: {len(mono_anomalies)}",
    ]
    report = build_report(classified, manifest, audit_lines)
    atomic_write_text(SKILLS_ANALYSIS_PATH, report)

    print(
        f"[classify] total={len(classified)} | confidence={dict(reason_counts)} "
        f"| cross_scope={len(cross_scope)} | low_conf={len(low_conf)} | mono_outliers={len(mono_anomalies)}"
    )

    if args.audit:
        print(f"\n=== LOW CONFIDENCE ({len(low_conf)}) ===")
        for item in low_conf:
            print(" ", item)
        print(f"\n=== CROSS SCOPE ({len(cross_scope)}) ===")
        for item in cross_scope:
            print(" ", item)
        print(f"\n=== MONOTONICITY OUTLIERS ({len(mono_anomalies)}) ===")
        for item in mono_anomalies:
            print(" ", item)
        print("\n=== PER-SKILL COUNTS ===")
        sk_cnt = Counter(q["skillId"] for q in classified)
        for sk in SKILLS_CATALOG:
            print(f"  {sk['id']:5s} ({sk['chapterId']:4s}): {sk_cnt[sk['id']]:3d} | {sk['titleEn']}")


if __name__ == "__main__":
    main()
