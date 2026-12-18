#!/usr/bin/env python3
"""Bilingual (Arabic + English) constants, chapter variable/unit glossaries, rich formulas, and per-skill vocab/formula cards for PHYS 103."""

CONSTANTS_AND_CONVERSIONS = [
    {
        "symbol": r"g",
        "nameAr": "تسارع الجاذبية الأرضية",
        "nameEn": "Free-fall acceleration",
        "valueTex": r"g = 9.8\ \text{m/s}^2",
    },
    {
        "symbol": r"\text{km/h} \leftrightarrow \text{m/s}",
        "nameAr": "تحويل السرعة",
        "nameEn": "Speed conversion",
        "valueTex": r"1\ \text{km/h} = \frac{5}{18}\ \text{m/s} \approx \frac{1}{3.6}\ \text{m/s}",
    },
    {
        "symbol": r"\text{hp} \leftrightarrow \text{W}",
        "nameAr": "الحصان الميكانيكي والواط",
        "nameEn": "Horsepower to Watts",
        "valueTex": r"1\ \text{hp} = 746\ \text{W}",
    },
    {
        "symbol": r"\text{rev} \leftrightarrow \text{rad}",
        "nameAr": "الدورات والراديان",
        "nameEn": "Revolutions to radians",
        "valueTex": r"1\ \text{rev} = 2\pi\ \text{rad},\quad 1\ \text{rpm} = \frac{2\pi}{60}\ \text{rad/s}",
    },
    {
        "symbol": r"\text{mi},\ \text{ft},\ \text{in}",
        "nameAr": "تحويلات الطول الشائعة",
        "nameEn": "Imperial length units",
        "valueTex": r"1\ \text{mi} = 1609\ \text{m},\quad 1\ \text{ft} = 0.3048\ \text{m},\quad 1\ \text{in} = 2.54\ \text{cm}",
    },
]

CHAPTER_GLOSSARIES: dict[str, list[dict]] = {
    "ch1": [
        {"symbol": r"L", "nameAr": "بُعد الطول", "nameEn": "Length dimension", "unit": r"\text{m}", "kind": "scalar"},
        {"symbol": r"M", "nameAr": "بُعد الكتلة", "nameEn": "Mass dimension", "unit": r"\text{kg}", "kind": "scalar"},
        {"symbol": r"T", "nameAr": "بُعد الزمن", "nameEn": "Time dimension", "unit": r"\text{s}", "kind": "scalar"},
        {"symbol": r"\rho", "nameAr": "الكثافة (الكتلة على الحجم)", "nameEn": "Density", "unit": r"\text{kg/m}^3", "kind": "scalar"},
    ],
    "ch2": [
        {"symbol": r"\Delta x", "nameAr": "الإزاحة (الموقع النهائي - الابتدائي)", "nameEn": "Displacement", "unit": r"\text{m}", "kind": "vector"},
        {"symbol": r"d", "nameAr": "المسافة الكلية المقطوعة", "nameEn": "Total distance", "unit": r"\text{m}", "kind": "scalar"},
        {"symbol": r"v_x,\ \bar{v}_x", "nameAr": "السرعة المتجهة (اللحظية / المتوسطة)", "nameEn": "Velocity (instantaneous / avg)", "unit": r"\text{m/s}", "kind": "vector"},
        {"symbol": r"a_x", "nameAr": "التسارع على خط مستقيم", "nameEn": "1D acceleration", "unit": r"\text{m/s}^2", "kind": "vector"},
        {"symbol": r"g", "nameAr": "مقدار تسارع السقوط الحر", "nameEn": "Magnitude of gravity accel.", "unit": r"\text{m/s}^2", "kind": "constant"},
    ],
    "ch3": [
        {"symbol": r"\vec{A}", "nameAr": "المتجه (مقدار واتجاه)", "nameEn": "Vector quantity", "unit": r"\text{حسب الكمية}", "kind": "vector"},
        {"symbol": r"A_x,\ A_y", "nameAr": "المركبة الأفقية والرأسية", "nameEn": "x and y components", "unit": r"\text{وحدة } A", "kind": "scalar"},
        {"symbol": r"r,\ \theta", "nameAr": "المقدار والزاوية من محور +x", "nameEn": "Polar magnitude and angle", "unit": r"\text{m},\ ^\circ\text{ or rad}", "kind": "scalar"},
        {"symbol": r"\hat{i},\ \hat{j},\ \hat{k}", "nameAr": "متجهات الوحدة على x, y, z", "nameEn": "Unit vectors along x, y, z", "unit": r"\text{بلا وحدة}", "kind": "vector"},
    ],
    "ch4": [
        {"symbol": r"\vec{r}", "nameAr": "متجه الموضع في المستوى", "nameEn": "2D position vector", "unit": r"\text{m}", "kind": "vector"},
        {"symbol": r"v_{0x},\ v_{0y}", "nameAr": "مركبتا السرعة الابتدائية للمقذوف", "nameEn": "Initial launch components", "unit": r"\text{m/s}", "kind": "scalar"},
        {"symbol": r"H,\ R", "nameAr": "أقصى ارتفاع والمدى الأفقي", "nameEn": "Max height & horizontal range", "unit": r"\text{m}", "kind": "scalar"},
        {"symbol": r"a_c\ (a_r),\ a_t", "nameAr": "التسارع المركزي (القطري) والمماسي", "nameEn": "Centripetal (radial) & tangential accel.", "unit": r"\text{m/s}^2", "kind": "vector"},
        {"symbol": r"T,\ f", "nameAr": "الزمن الدوري والتردد", "nameEn": "Period and frequency", "unit": r"\text{s},\ \text{Hz}", "kind": "scalar"},
    ],
    "ch5": [
        {"symbol": r"\vec{F},\ \sum\vec{F}", "nameAr": "القوة ومحصلة القوى", "nameEn": "Force and net force", "unit": r"\text{N}", "kind": "vector"},
        {"symbol": r"m", "nameAr": "الكتلة (مقياس القصور الذاتي)", "nameEn": "Mass (inertia)", "unit": r"\text{kg}", "kind": "scalar"},
        {"symbol": r"F_g = mg", "nameAr": "قوة الوزن للأسفل دائماً", "nameEn": "Gravitational force (weight)", "unit": r"\text{N}", "kind": "vector"},
        {"symbol": r"n", "nameAr": "القوة العمودية على السطح", "nameEn": "Normal force", "unit": r"\text{N}", "kind": "vector"},
        {"symbol": r"T", "nameAr": "قوة الشد في الحبل", "nameEn": "Tension force", "unit": r"\text{N}", "kind": "vector"},
        {"symbol": r"f_s,\ f_k", "nameAr": "الاحتكاك السكوني والحركي", "nameEn": "Static & kinetic friction", "unit": r"\text{N}", "kind": "vector"},
        {"symbol": r"\mu_s,\ \mu_k", "nameAr": "معاملا الاحتكاك السكوني والحركي", "nameEn": "Static & kinetic coefficients", "unit": r"\text{بلا وحدة}", "kind": "scalar"},
    ],
    "ch6": [
        {"symbol": r"F_c", "nameAr": "محصلة القوة الجاذبة للمركز", "nameEn": "Net centripetal force", "unit": r"\text{N}", "kind": "vector"},
        {"symbol": r"r", "nameAr": "نصف قطر المسار الدائري", "nameEn": "Radius of circular path", "unit": r"\text{m}", "kind": "scalar"},
        {"symbol": r"v_{\max}", "nameAr": "أقصى سرعة آمنة بدون انزلاق", "nameEn": "Maximum safe curve speed", "unit": r"\text{m/s}", "kind": "scalar"},
        {"symbol": r"\theta", "nameAr": "زاوية ميل الطريق أو البندول", "nameEn": "Banking or pendulum angle", "unit": r"^\circ", "kind": "scalar"},
    ],
    "ch7": [
        {"symbol": r"W", "nameAr": "الشغل المبذول (كمية قياسية)", "nameEn": "Mechanical work", "unit": r"\text{J}\ (\text{N}\cdot\text{m})", "kind": "scalar"},
        {"symbol": r"K", "nameAr": "الطاقة الحركية", "nameEn": "Kinetic energy", "unit": r"\text{J}", "kind": "scalar"},
        {"symbol": r"k", "nameAr": "ثابت مرونة النابض (هوك)", "nameEn": "Spring force constant", "unit": r"\text{N/m}", "kind": "scalar"},
        {"symbol": r"x", "nameAr": "الاستطالة أو الانضغاط عن الاتزان", "nameEn": "Spring displacement from equilibrium", "unit": r"\text{m}", "kind": "scalar"},
        {"symbol": r"P", "nameAr": "القدرة الميكانيكية (القسم 7.8)", "nameEn": "Mechanical power", "unit": r"\text{W}\ (\text{J/s})", "kind": "scalar"},
    ],
    "ch8": [
        {"symbol": r"U_g = mgy", "nameAr": "طاقة الوضع الجاذبية", "nameEn": "Gravitational potential energy", "unit": r"\text{J}", "kind": "scalar"},
        {"symbol": r"U_s = \frac{1}{2}kx^2", "nameAr": "طاقة الوضع المرونية في النابض", "nameEn": "Elastic potential energy", "unit": r"\text{J}", "kind": "scalar"},
        {"symbol": r"E_{\text{mech}}", "nameAr": "الطاقة الميكانيكية الكلية (K + U)", "nameEn": "Total mechanical energy", "unit": r"\text{J}", "kind": "scalar"},
        {"symbol": r"W_{\text{nc}}", "nameAr": "شغل القوى غير المحافظة (كالاحتكاك)", "nameEn": "Nonconservative work", "unit": r"\text{J}", "kind": "scalar"},
    ],
    "ch9": [
        {"symbol": r"\vec{p} = m\vec{v}", "nameAr": "كمية الحركة الخطية (الزخم)", "nameEn": "Linear momentum", "unit": r"\text{kg}\cdot\text{m/s}", "kind": "vector"},
        {"symbol": r"\vec{I} = \Delta\vec{p}", "nameAr": "الدفع المؤثر على الجسم", "nameEn": "Impulse", "unit": r"\text{N}\cdot\text{s}", "kind": "vector"},
        {"symbol": r"\vec{F}_{\text{avg}}", "nameAr": "متوسط قوة التصادم", "nameEn": "Average collision force", "unit": r"\text{N}", "kind": "vector"},
        {"symbol": r"\Delta t", "nameAr": "زمن التلامس أثناء التصادم", "nameEn": "Collision contact duration", "unit": r"\text{s}", "kind": "scalar"},
    ],
    "ch10": [
        {"symbol": r"\theta", "nameAr": "الموضع/الإزاحة الزاوية بالراديان", "nameEn": "Angular position / displacement", "unit": r"\text{rad}", "kind": "scalar"},
        {"symbol": r"\omega", "nameAr": "السرعة الزاوية", "nameEn": "Angular velocity", "unit": r"\text{rad/s}", "kind": "scalar"},
        {"symbol": r"\alpha", "nameAr": "التسارع الزاوي", "nameEn": "Angular acceleration", "unit": r"\text{rad/s}^2", "kind": "scalar"},
        {"symbol": r"I", "nameAr": "عزم القصور الذاتي الدوراني", "nameEn": "Moment of inertia", "unit": r"\text{kg}\cdot\text{m}^2", "kind": "scalar"},
        {"symbol": r"\tau", "nameAr": "العزم حول محور الدوران", "nameEn": "Torque", "unit": r"\text{N}\cdot\text{m}", "kind": "vector"},
        {"symbol": r"K_R", "nameAr": "الطاقة الحركية الدورانية", "nameEn": "Rotational kinetic energy", "unit": r"\text{J}", "kind": "scalar"},
    ],
}

CHAPTER_FORMULAS_RICH: dict[str, list[dict]] = {
    "ch1": [
        {
            "label": "Dimensional Analysis",
            "labelAr": "الأبعاد الأساسية للميكانيكا",
            "labelEn": "Base Mechanical Dimensions",
            "tex": r"[x] = L,\quad [v] = LT^{-1},\quad [a] = LT^{-2},\quad [F] = MLT^{-2},\quad [E] = ML^2T^{-2}",
            "whenAr": "للتحقق من تجانس أي معادلة فيزيائية أو استنتاج بُعد ثابت مجهول.",
            "whenEn": "Verify equation consistency or deduce dimensions of an unknown constant.",
            "variables": [
                {"symbol": r"L", "nameAr": "الطول", "nameEn": "Length", "unit": r"\text{m}"},
                {"symbol": r"M", "nameAr": "الكتلة", "nameEn": "Mass", "unit": r"\text{kg}"},
                {"symbol": r"T", "nameAr": "الزمن", "nameEn": "Time", "unit": r"\text{s}"},
            ],
        },
        {
            "label": "Density & Volume",
            "labelAr": "الكثافة (القسم 1.1)",
            "labelEn": "Density Definition",
            "tex": r"\rho = \frac{m}{V},\qquad [\rho] = M L^{-3}",
            "whenAr": "لربط الكتلة بالحجم في مسائل الأبعاد وتحويل الوحدات.",
            "whenEn": "Relate mass and volume in dimensional and conversion problems.",
            "variables": [
                {"symbol": r"\rho", "nameAr": "الكثافة", "nameEn": "Density", "unit": r"\text{kg/m}^3"},
                {"symbol": r"m", "nameAr": "الكتلة", "nameEn": "Mass", "unit": r"\text{kg}"},
                {"symbol": r"V", "nameAr": "الحجم", "nameEn": "Volume", "unit": r"\text{m}^3"},
            ],
        },
        {
            "label": "Unit Conversion",
            "labelAr": "تحويل الوحدات (القسم 1.5)",
            "labelEn": "Unit Conversions",
            "tex": r"1\ \text{km/h} = \frac{5}{18}\ \text{m/s},\qquad 1\ \text{m} = 3.281\ \text{ft},\qquad 1\ \text{mi} = 1609\ \text{m}",
            "whenAr": "لتحويل السرعة أو الطول أو المساحة والحجم ($\\text{factor}^2, \\text{factor}^3$) إلى SI.",
            "whenEn": "Convert speed, length, area, or volume units into SI units.",
            "variables": [
                {"symbol": r"\text{km/h}", "nameAr": "كيلومتر/ساعة", "nameEn": "km per hour", "unit": r"\text{÷ 3.6 → m/s}"},
            ],
        },
    ],
    "ch2": [
        {
            "label": "Average Velocity & Speed",
            "labelAr": "السرعة المتجهة والقياسية المتوسطة",
            "labelEn": "Average Velocity & Average Speed",
            "tex": r"\bar{v}_x = \frac{x_f - x_i}{\Delta t},\qquad \bar{v}_{\text{speed}} = \frac{d_{\text{total}}}{\Delta t}",
            "whenAr": "السرعة المتجهة تعتمد على الإزاحة ($x_f - x_i$) بإشارتها، والقياسية على المسافة الكلية.",
            "whenEn": "Average velocity uses signed displacement; average speed uses total distance.",
            "variables": [
                {"symbol": r"x_f,\ x_i", "nameAr": "الموقع النهائي والابتدائي", "nameEn": "Final & initial position", "unit": r"\text{m}"},
                {"symbol": r"d_{\text{total}}", "nameAr": "المسافة الكلية", "nameEn": "Total distance", "unit": r"\text{m}"},
                {"symbol": r"\Delta t", "nameAr": "الزمن الكلي", "nameEn": "Elapsed time", "unit": r"\text{s}"},
            ],
        },
        {
            "label": "Instantaneous Calculus",
            "labelAr": "السرعة والتسارع اللحظيان (اشتقاق)",
            "labelEn": "Instantaneous Velocity & Acceleration",
            "tex": r"v_x = \frac{dx}{dt},\qquad a_x = \frac{dv_x}{dt} = \frac{d^2x}{dt^2}",
            "whenAr": "عندما تُعطى $x(t)$ أو $v(t)$ كدالة في الزمن أو رسم بياني (الميل والمساحة).",
            "whenEn": "Use when position/velocity is a function of time or from motion graphs.",
            "variables": [
                {"symbol": r"v_x", "nameAr": "السرعة اللحظية (ميل x-t)", "nameEn": "Instantaneous velocity", "unit": r"\text{m/s}"},
                {"symbol": r"a_x", "nameAr": "التسارع اللحظي (ميل v-t)", "nameEn": "Instantaneous acceleration", "unit": r"\text{m/s}^2"},
            ],
        },
        {
            "label": "Velocity-Time (Constant a)",
            "labelAr": "معادلة السرعة والزمن (تسارع ثابت)",
            "labelEn": "1D Kinematics: Velocity-Time",
            "tex": r"v_x = v_{x0} + a_x t",
            "whenAr": "عند ثبات التسارع وغياب الإزاحة $\\Delta x$.",
            "whenEn": "Constant acceleration when displacement is missing.",
            "variables": [
                {"symbol": r"v_{x0},\ v_x", "nameAr": "السرعة الابتدائية والنهائية", "nameEn": "Initial & final velocity", "unit": r"\text{m/s}"},
                {"symbol": r"a_x,\ t", "nameAr": "التسارع والزمن", "nameEn": "Acceleration & time", "unit": r"\text{m/s}^2,\ \text{s}"},
            ],
        },
        {
            "label": "Position-Time & Timeless",
            "labelAr": "معادلتا الموقع والخالية من الزمن",
            "labelEn": "Position-Time & Timeless Equations",
            "tex": r"x - x_0 = v_{x0}t + \frac{1}{2}a_x t^2,\qquad v_x^2 = v_{x0}^2 + 2a_x(x - x_0)",
            "whenAr": "الأولى عند غياب $v_x$، والثانية عند غياب الزمن $t$ (مثل التباطؤ حتى التوقف).",
            "whenEn": "Use first without final velocity; use second without time t.",
            "variables": [
                {"symbol": r"x - x_0", "nameAr": "الإزاحة", "nameEn": "Displacement", "unit": r"\text{m}"},
            ],
        },
        {
            "label": "Free Fall",
            "labelAr": "معادلات السقوط الحر",
            "labelEn": "Freely Falling Objects",
            "tex": r"v_y = v_{0y} - g t,\qquad y - y_0 = v_{0y}t - \frac{1}{2}g t^2,\qquad t_{\text{top}} = \frac{v_{0y}}{g},\quad h_{\max} = \frac{v_{0y}^2}{2g}",
            "whenAr": "للحركة الرأسية الحرة حيث $a_y = -g = -9.8\\text{ m/s}^2$ للأسفل دائماً.",
            "whenEn": "Vertical motion under gravity alone (a_y = -9.8 m/s^2 downward).",
            "variables": [
                {"symbol": r"v_{0y}", "nameAr": "السرعة الرأسية الابتدائية", "nameEn": "Initial vertical velocity", "unit": r"\text{m/s}"},
                {"symbol": r"g", "nameAr": "تسارع الجاذبية", "nameEn": "Gravity acceleration", "unit": r"9.8\ \text{m/s}^2"},
            ],
        },
    ],
    "ch3": [
        {
            "label": "Polar <-> Cartesian",
            "labelAr": "التحويل بين القطبية والديكارتية",
            "labelEn": "Polar & Cartesian Coordinates",
            "tex": r"x = r\cos\theta,\quad y = r\sin\theta,\qquad r = \sqrt{x^2 + y^2},\quad \tan\theta = \frac{y}{x}",
            "whenAr": "لإيجاد الإحداثيات $(x,y)$ من المسافة والزاوية $(r,\\theta)$ أو العكس مع ضبط الربع.",
            "whenEn": "Convert between (r, theta) and (x, y); adjust theta for quadrant.",
            "variables": [
                {"symbol": r"r", "nameAr": "البُعد القطبي (المقدار)", "nameEn": "Polar radius / magnitude", "unit": r"\text{m}"},
                {"symbol": r"\theta", "nameAr": "الزاوية من محور +x", "nameEn": "Angle from +x axis", "unit": r"^\circ"},
            ],
        },
        {
            "label": "Vector Components & Resultant",
            "labelAr": "تحليل المتجهات والمحصلة",
            "labelEn": "Vector Components & Resultant",
            "tex": r"A_x = A\cos\theta,\quad A_y = A\sin\theta,\qquad \vec{R} = R_x\hat{i} + R_y\hat{j},\quad |\vec{R}| = \sqrt{R_x^2 + R_y^2}",
            "whenAr": "لجمع عدة متجهات بدقة: نجمع المركبات المتشابهة على $x, y, z$.",
            "whenEn": "Sum vectors by adding x, y, z components separately.",
            "variables": [
                {"symbol": r"A_x,\ A_y", "nameAr": "مركبتا المتجه", "nameEn": "Vector components", "unit": r"\text{حسب الكمية}"},
                {"symbol": r"|\vec{R}|", "nameAr": "مقدار المحصلة", "nameEn": "Resultant magnitude", "unit": r"\text{حسب الكمية}"},
            ],
        },
        {
            "label": "Law of Cosines Sum",
            "labelAr": "مقدار محصلة متجهين بزاوية",
            "labelEn": "Magnitude of Two Vectors Sum",
            "tex": r"|\vec{A} + \vec{B}| = \sqrt{A^2 + B^2 + 2AB\cos\theta},\qquad |A-B| \le |\vec{A}+\vec{B}| \le A+B",
            "whenAr": "عند معرفة مقداري متجهين والزاوية $\\theta$ المحصورة بين ذيليهما.",
            "whenEn": "Use given magnitudes A, B and angle theta between their tails.",
            "variables": [
                {"symbol": r"\theta", "nameAr": "الزاوية بين المتجهين", "nameEn": "Angle between vectors", "unit": r"^\circ"},
            ],
        },
    ],
    "ch4": [
        {
            "label": "2D Constant Acceleration",
            "labelAr": "الحركة في بُعدين بتسارع ثابت",
            "labelEn": "2D Motion with Constant Acceleration",
            "tex": r"\vec{v}(t) = \vec{v}_0 + \vec{a}t,\qquad \vec{r}(t) = \vec{r}_0 + \vec{v}_0 t + \frac{1}{2}\vec{a}t^2",
            "whenAr": "عندما تُعطى المتجهات بدلالة $\\hat{i}, \\hat{j}$: نفصل معادلات $x$ عن $y$.",
            "whenEn": "Split vector kinematics cleanly into independent x and y equations.",
            "variables": [
                {"symbol": r"\vec{r},\ \vec{v},\ \vec{a}", "nameAr": "الموضع والسرعة والتسارع", "nameEn": "Position, velocity, acceleration", "unit": r"\text{m},\ \text{m/s},\ \text{m/s}^2"},
            ],
        },
        {
            "label": "Projectile Equations",
            "labelAr": "حركة المقذوفات (المركبات)",
            "labelEn": "Projectile Motion Components",
            "tex": r"x = (v_0\cos\theta_0)t,\qquad y - y_0 = (v_0\sin\theta_0)t - \frac{1}{2}g t^2,\qquad v = \sqrt{v_x^2 + v_y^2}",
            "whenAr": "صالحة لكل المقذوفات (الأفقي $\\theta_0=0$ أو المائل من أي ارتفاع).",
            "whenEn": "Valid for all projectiles including launches from elevated heights.",
            "variables": [
                {"symbol": r"\theta_0", "nameAr": "زاوية الإطلاق فوق الأفقي", "nameEn": "Launch angle above horizontal", "unit": r"^\circ"},
                {"symbol": r"t", "nameAr": "زمن الطيران المشترك", "nameEn": "Flight time", "unit": r"\text{s}"},
            ],
        },
        {
            "label": "Symmetric Projectile Range & Height",
            "labelAr": "أقصى ارتفاع والمدى الأفقي (نفس المستوى)",
            "labelEn": "Peak Height & Range (Same Level)",
            "tex": r"H = \frac{v_0^2\sin^2\theta_0}{2g},\qquad R = \frac{v_0^2\sin(2\theta_0)}{g},\qquad T_{\text{flight}} = \frac{2v_0\sin\theta_0}{g}",
            "whenAr": "تُستخدم فقط عندما يعود المقذوف إلى نفس ارتفاع إطلاقه ($y_f = y_0$).",
            "whenEn": "Only valid when launch and landing elevations are equal.",
            "variables": [
                {"symbol": r"H,\ R", "nameAr": "أقصى ارتفاع والمدى", "nameEn": "Max height & range", "unit": r"\text{m}"},
            ],
        },
        {
            "label": "Centripetal & Total Acceleration",
            "labelAr": "التسارع المركزي والكلي",
            "labelEn": "Uniform & Non-Uniform Circular Accel.",
            "tex": r"a_c = a_r = \frac{v^2}{r} = \frac{4\pi^2 r}{T^2},\qquad a_t = \frac{dv}{dt},\qquad a = \sqrt{a_r^2 + a_t^2}",
            "whenAr": "المركبة القطرية $a_r$ نحو المركز دائماً، والمماسية $a_t$ عند تغير مقدار السرعة.",
            "whenEn": "Radial points inward; tangential equals rate of change of speed.",
            "variables": [
                {"symbol": r"r,\ T", "nameAr": "نصف القطر والزمن الدوري", "nameEn": "Radius & period", "unit": r"\text{m},\ \text{s}"},
                {"symbol": r"a_r,\ a_t", "nameAr": "التسارع القطري والمماسي", "nameEn": "Radial & tangential accel.", "unit": r"\text{m/s}^2"},
            ],
        },
    ],
    "ch5": [
        {
            "label": "Newton's Second Law",
            "labelAr": "قانون نيوتن الثاني والوزن",
            "labelEn": "Newton's Second Law & Weight",
            "tex": r"\sum \vec{F} = m\vec{a},\qquad F_g = mg,\qquad \sum F_x = ma_x,\quad \sum F_y = ma_y",
            "whenAr": "لإيجاد التسارع من محصلة القوى أو القوة المجهولة بعد رسم مخطط الجسم الحر.",
            "whenEn": "Relate net force components to acceleration components via free-body diagram.",
            "variables": [
                {"symbol": r"\sum\vec{F}", "nameAr": "محصلة القوى", "nameEn": "Net external force", "unit": r"\text{N}"},
                {"symbol": r"m", "nameAr": "كتلة الجسم", "nameEn": "Mass", "unit": r"\text{kg}"},
            ],
        },
        {
            "label": "Elevators & Apparent Weight",
            "labelAr": "المصعد والوزن الظاهري",
            "labelEn": "Elevator Normal Force / Tension",
            "tex": r"n = m(g + a_y),\qquad T = m(g + a_y)",
            "whenAr": "اختر $+a_y$ للتسارع للأعلى و $-a_y$ للتسارع للأسفل ($a_y=0$ عند السرعة الثابتة).",
            "whenEn": "Use +a_y for upward acceleration and -a_y for downward acceleration.",
            "variables": [
                {"symbol": r"n,\ T", "nameAr": "قراءة الميزان / الشد", "nameEn": "Apparent weight / tension", "unit": r"\text{N}"},
                {"symbol": r"a_y", "nameAr": "التسارع الرأسي", "nameEn": "Vertical acceleration", "unit": r"\text{m/s}^2"},
            ],
        },
        {
            "label": "Incline & Connected Pulleys",
            "labelAr": "السطح المائل الأملس وآلة أتوود",
            "labelEn": "Frictionless Incline & Atwood",
            "tex": r"a_{\text{incline}} = g\sin\theta,\qquad n = mg\cos\theta,\qquad a_{\text{Atwood}} = \frac{m_2 - m_1}{m_1 + m_2}g,\quad T = \frac{2m_1 m_2}{m_1 + m_2}g",
            "whenAr": "لجسم على مائل أملس أو كتلتين متصلتين بحبل خفيف وبكرة مهملة الكتلة.",
            "whenEn": "For smooth inclines and ideal pulley-connected mass systems.",
            "variables": [
                {"symbol": r"\theta", "nameAr": "زاوية السطح المائل", "nameEn": "Incline angle", "unit": r"^\circ"},
                {"symbol": r"m_1,\ m_2", "nameAr": "الكتلتان المترابطتان", "nameEn": "Connected masses", "unit": r"\text{kg}"},
            ],
        },
        {
            "label": "Static & Kinetic Friction",
            "labelAr": "الاحتكاك السكوني والحركي",
            "labelEn": "Static & Kinetic Friction",
            "tex": r"f_s \le f_{s,\max} = \mu_s n,\qquad f_k = \mu_k n",
            "whenAr": "احسب العمودية $n$ أولاً من $\\sum F_y = 0$ (تتغير عند الدفع أو السحب بزاوية أو على مائل).",
            "whenEn": "Always solve normal force n first from perpendicular force balance.",
            "variables": [
                {"symbol": r"\mu_s,\ \mu_k", "nameAr": "معاملا الاحتكاك", "nameEn": "Coefficients of friction", "unit": r"\text{بلا وحدة}"},
                {"symbol": r"n", "nameAr": "القوة العمودية", "nameEn": "Normal force", "unit": r"\text{N}"},
            ],
        },
    ],
    "ch6": [
        {
            "label": "Centripetal Force & Flat Curve",
            "labelAr": "القوة المركزية والمنعطف الأفقي",
            "labelEn": "Centripetal Force & Flat Curve",
            "tex": r"\sum F_r = \frac{m v^2}{r},\qquad v_{\max,\text{flat}} = \sqrt{\mu_s g r}",
            "whenAr": "الاحتكاك السكوني يوفّر القوة المركزية على منعطف أفقي مستوٍ.",
            "whenEn": "Static friction provides inward force on an unbanked flat curve.",
            "variables": [
                {"symbol": r"F_r", "nameAr": "محصلة القوى نحو المركز", "nameEn": "Radial net force", "unit": r"\text{N}"},
                {"symbol": r"\mu_s", "nameAr": "معامل الاحتكاك السكوني", "nameEn": "Static friction coeff.", "unit": r"\text{بلا وحدة}"},
            ],
        },
        {
            "label": "Banked Curve & Conical Pendulum",
            "labelAr": "المنعطف المائل والبندول المخروطي",
            "labelEn": "Banked Curve & Conical Pendulum",
            "tex": r"\tan\theta = \frac{v^2}{r g},\qquad T\cos\theta = mg,\quad T\sin\theta = \frac{mv^2}{r}",
            "whenAr": "منعطف مائل أملس بدون احتكاك، أو جسم يدور أفقياً بحبل يميل بزاوية $\\theta$ عن الرأسي.",
            "whenEn": "Frictionless banked curve or conical pendulum moving in a horizontal circle.",
            "variables": [
                {"symbol": r"\theta", "nameAr": "زاوية الميل", "nameEn": "Banking / cone angle", "unit": r"^\circ"},
                {"symbol": r"r", "nameAr": "نصف قطر الدوران الأفقي", "nameEn": "Horizontal circle radius", "unit": r"\text{m}"},
            ],
        },
        {
            "label": "Vertical Circular Motion",
            "labelAr": "الحركة الدائرية الرأسية",
            "labelEn": "Vertical Circle Tensions & Min Speed",
            "tex": r"T_{\text{bot}} - mg = \frac{mv^2}{r},\qquad T_{\text{top}} + mg = \frac{mv^2}{r},\qquad v_{\min,\text{top}} = \sqrt{g r}",
            "whenAr": "أقصى شد عند القاع، وأدنى شد (أو أدنى سرعة للبقاء في المسار $T_{\\text{top}}=0$) عند القمة.",
            "whenEn": "Tension peaks at bottom; critical minimum speed at top occurs when T = 0.",
            "variables": [
                {"symbol": r"T_{\text{bot}},\ T_{\text{top}}", "nameAr": "الشد في الأسفل والقمة", "nameEn": "Bottom & top tension", "unit": r"\text{N}"},
            ],
        },
    ],
    "ch7": [
        {
            "label": "Constant Work & Dot Product",
            "labelAr": "شغل القوة الثابتة والضرب القياسي",
            "labelEn": "Work by Constant Force & Dot Product",
            "tex": r"W = Fd\cos\theta = \vec{F}\cdot\Delta\vec{r} = F_x\Delta x + F_y\Delta y + F_z\Delta z",
            "whenAr": "عند ثبات القوة (بزاوية أو بالمركبات). الشغل صفر إذا كانت $\\theta = 90^\\circ$.",
            "whenEn": "Constant force work via angle or vector dot product.",
            "variables": [
                {"symbol": r"W", "nameAr": "الشغل المبذول", "nameEn": "Work done", "unit": r"\text{J}"},
                {"symbol": r"\theta", "nameAr": "الزاوية بين القوة والإزاحة", "nameEn": "Angle between F and dr", "unit": r"^\circ"},
            ],
        },
        {
            "label": "Varying Force & Spring Work",
            "labelAr": "شغل القوة المتغيرة والنابض (القسم 7.4)",
            "labelEn": "Varying-Force & Spring Work",
            "tex": r"W = \int_{x_i}^{x_f} F_x\,dx,\qquad W_s = \frac{1}{2}kx_i^2 - \frac{1}{2}kx_f^2,\qquad F_s = -kx",
            "whenAr": "من المساحة تحت منحنى $(F\\text{-}x)$، أو التكامل، أو لشد/انضغاط نابض.",
            "whenEn": "Area under F(x) curve, integral of F(x), or Hooke's law spring work.",
            "variables": [
                {"symbol": r"k", "nameAr": "ثابت النابض", "nameEn": "Spring constant", "unit": r"\text{N/m}"},
                {"symbol": r"x_i,\ x_f", "nameAr": "استطالة البداية والنهاية", "nameEn": "Initial & final stretch", "unit": r"\text{m}"},
            ],
        },
        {
            "label": "Work-Kinetic Energy Theorem",
            "labelAr": "نظرية الشغل والطاقة الحركية",
            "labelEn": "Work–Kinetic Energy Theorem",
            "tex": r"W_{\text{net}} = \Delta K = K_f - K_i = \frac{1}{2}mv_f^2 - \frac{1}{2}mv_i^2",
            "whenAr": "يربط الشغل المحصل مباشرة بتغير السرعة دون الحاجة لحساب التسارع أو الزمن.",
            "whenEn": "Relates total net work directly to speed change.",
            "variables": [
                {"symbol": r"K", "nameAr": "الطاقة الحركية", "nameEn": "Kinetic energy", "unit": r"\text{J}"},
                {"symbol": r"W_{\text{net}}", "nameAr": "الشغل الكلي المحصل", "nameEn": "Net work", "unit": r"\text{J}"},
            ],
        },
        {
            "label": "Mechanical Power (7.8)",
            "labelAr": "القدرة الميكانيكية (القسم 7.8)",
            "labelEn": "Average & Instantaneous Power",
            "tex": r"P_{\text{avg}} = \frac{W}{\Delta t},\qquad P = \vec{F}\cdot\vec{v} = Fv\cos\theta,\qquad 1\ \text{hp} = 746\ \text{W}",
            "whenAr": "المتوسطة من الشغل على الزمن، واللحظية عند حركة بسرعة $v$ تحت قوة $F$.",
            "whenEn": "Use W/dt for average power or F·v when force acts at speed v.",
            "variables": [
                {"symbol": r"P", "nameAr": "القدرة", "nameEn": "Power", "unit": r"\text{W}"},
            ],
        },
    ],
    "ch8": [
        {
            "label": "Conservation of Mechanical Energy",
            "labelAr": "حفظ الطاقة الميكانيكية (نظام معزول أملس)",
            "labelEn": "Conservation of Mechanical Energy",
            "tex": r"K_i + U_{gi} + U_{si} = K_f + U_{gf} + U_{sf},\qquad U_g = mgy,\quad U_s = \frac{1}{2}kx^2",
            "whenAr": "عند غياب الاحتكاك والقوى الخارجية المبدّدة للطاقة.",
            "whenEn": "Valid when only gravity and/or springs do work (no friction).",
            "variables": [
                {"symbol": r"U_g,\ U_s", "nameAr": "طاقة الوضع الجاذبية والمرونية", "nameEn": "Gravitational & spring PE", "unit": r"\text{J}"},
                {"symbol": r"y", "nameAr": "الارتفاع عن المرجع", "nameEn": "Height above reference", "unit": r"\text{m}"},
            ],
        },
        {
            "label": "Nonconservative Forces",
            "labelAr": "فقد الطاقة بالاحتكاك (القوة غير المحافظة)",
            "labelEn": "Mechanical Energy Change with Friction",
            "tex": r"\Delta E_{\text{mech}} = (K_f + U_f) - (K_i + U_i) = -f_k d = W_{\text{nc}}",
            "whenAr": "عند وجود احتكاك على مسافة $d$ (وعلى المائل $f_k = \\mu_k mg\\cos\\theta$).",
            "whenEn": "Energy lost as thermal energy across rough distance d.",
            "variables": [
                {"symbol": r"f_k,\ d", "nameAr": "قوة الاحتكاك الحركي والمسافة", "nameEn": "Kinetic friction & rough path", "unit": r"\text{N},\ \text{m}"},
            ],
        },
        {
            "label": "Potential Energy Function U(x)",
            "labelAr": "استنتاج القوة المحافظة من طاقة الوضع",
            "labelEn": "Conservative Force from U(x)",
            "tex": r"F_x(x) = -\frac{dU(x)}{dx},\qquad \Delta U = -\int_{x_i}^{x_f} F_x\,dx",
            "whenAr": "عند إعطاء دالة $U(x)$ وطلب القوة أو نقاط الاتزان ($F_x = 0$).",
            "whenEn": "Differentiate U(x) with a minus sign to obtain conservative force F_x.",
            "variables": [
                {"symbol": r"U(x)", "nameAr": "دالة طاقة الوضع", "nameEn": "Potential energy function", "unit": r"\text{J}"},
                {"symbol": r"F_x", "nameAr": "القوة المحافظة", "nameEn": "Conservative force", "unit": r"\text{N}"},
            ],
        },
    ],
    "ch9": [
        {
            "label": "Momentum & Impulse",
            "labelAr": "كمية الحركة والدفع ونظرية الدفع",
            "labelEn": "Momentum, Impulse & F-t Graph",
            "tex": r"\vec{p} = m\vec{v},\qquad \vec{I} = \Delta\vec{p} = m(\vec{v}_f - \vec{v}_i) = \int \vec{F}\,dt = \vec{F}_{\text{avg}}\Delta t,\qquad K = \frac{p^2}{2m}",
            "whenAr": "لحساب تغير الزخم (خاصة بالارتداد بإشارة عكسية)، ومتوسط القوة، والمساحة تحت منحنى $(F\\text{-}t)$.",
            "whenEn": "Rebounds (watch opposite velocity signs!), average force, and area under F-t graph.",
            "variables": [
                {"symbol": r"\vec{p}", "nameAr": "كمية الحركة", "nameEn": "Linear momentum", "unit": r"\text{kg}\cdot\text{m/s}"},
                {"symbol": r"\vec{I}", "nameAr": "الدفع", "nameEn": "Impulse", "unit": r"\text{N}\cdot\text{s}"},
                {"symbol": r"\vec{F}_{\text{avg}},\ \Delta t", "nameAr": "متوسط القوة وزمن التلامس", "nameEn": "Average force & time", "unit": r"\text{N},\ \text{s}"},
            ],
        },
        {
            "label": "Inelastic & Recoil",
            "labelAr": "التصادم غير المرن والالتحام والارتداد",
            "labelEn": "1D Inelastic Collisions & Recoil",
            "tex": r"m_1 v_{1i} + m_2 v_{2i} = (m_1 + m_2) v_f,\qquad 0 = m_1 v_{1f} + m_2 v_{2f}",
            "whenAr": "الزخم محفوظ دائماً في التصادم المعزول (والطاقة الحركية غير محفوظة عند الالتحام).",
            "whenEn": "Momentum is conserved for sticking objects and recoil explosions.",
            "variables": [
                {"symbol": r"v_f", "nameAr": "السرعة المشتركة بعد الالتحام", "nameEn": "Common final velocity", "unit": r"\text{m/s}"},
            ],
        },
        {
            "label": "Elastic 1D Collision",
            "labelAr": "التصادم المرن في بُعد واحد",
            "labelEn": "1D Elastic Collisions",
            "tex": r"m_1 v_{1i} + m_2 v_{2i} = m_1 v_{1f} + m_2 v_{2f},\qquad v_{1i} - v_{2i} = -(v_{1f} - v_{2f})",
            "whenAr": "يُحفظ الزخم والطاقة الحركية معاً (وإذا كانت $v_{2i}=0$: $v_{1f}=\\frac{m_1-m_2}{m_1+m_2}v_{1i}$).",
            "whenEn": "Both momentum and kinetic energy conserved; use relative velocity shortcut.",
            "variables": [
                {"symbol": r"v_{1f},\ v_{2f}", "nameAr": "السرعتان بعد التصادم", "nameEn": "Final velocities", "unit": r"\text{m/s}"},
            ],
        },
        {
            "label": "2D Collisions",
            "labelAr": "حفظ الزخم في بُعدين",
            "labelEn": "2D Momentum Conservation",
            "tex": r"\sum p_{xi} = \sum p_{xf},\qquad \sum p_{yi} = \sum p_{yf}",
            "whenAr": "في التصادمات المائلة أو المتعامدة أو انفجار لثلاث قطع: نفصل $x$ عن $y$.",
            "whenEn": "Apply momentum conservation independently along x and y axes.",
            "variables": [
                {"symbol": r"p_x,\ p_y", "nameAr": "مركبتا الزخم", "nameEn": "Momentum components", "unit": r"\text{kg}\cdot\text{m/s}"},
            ],
        },
    ],
    "ch10": [
        {
            "label": "Rotational Kinematics",
            "labelAr": "معادلات الدوران والربط بالخطي",
            "labelEn": "Rotational Kinematics & Linear Link",
            "tex": r"\omega = \omega_0 + \alpha t,\quad \Delta\theta = \omega_0 t + \frac{1}{2}\alpha t^2,\quad \omega^2 = \omega_0^2 + 2\alpha\Delta\theta,\qquad v = r\omega,\ a_t = r\alpha",
            "whenAr": "لتغير الدوران بتسارع زاوي ثابت $\\alpha$ (تأكد من التحويل للراديان $\\text{rad}$).",
            "whenEn": "Constant angular acceleration; convert rev or rpm to rad and rad/s first.",
            "variables": [
                {"symbol": r"\theta,\ \omega,\ \alpha", "nameAr": "الإزاحة والسرعة والتسارع الزاوي", "nameEn": "Angular pos, vel, accel", "unit": r"\text{rad},\ \text{rad/s},\ \text{rad/s}^2"},
                {"symbol": r"r", "nameAr": "البُعد عن محور الدوران", "nameEn": "Radius from axis", "unit": r"\text{m}"},
            ],
        },
        {
            "label": "Moment of Inertia & Rot. KE",
            "labelAr": "عزم القصور الذاتي والطاقة الدورانية",
            "labelEn": "Moment of Inertia & Rotational KE",
            "tex": r"I = \sum m_i r_i^2,\quad I_{\text{disk}} = \frac{1}{2}MR^2,\quad I_{\text{rod,end}} = \frac{1}{3}ML^2,\quad K_R = \frac{1}{2}I\omega^2",
            "whenAr": "لحساب القصور الذاتي لكتل نقطية أو أجسام منتظمة وطاقة الحركة الدورانية.",
            "whenEn": "Evaluate rotational inertia around a fixed axis and rotational kinetic energy.",
            "variables": [
                {"symbol": r"I", "nameAr": "عزم القصور الذاتي", "nameEn": "Moment of inertia", "unit": r"\text{kg}\cdot\text{m}^2"},
                {"symbol": r"K_R", "nameAr": "الطاقة الحركية الدورانية", "nameEn": "Rotational kinetic energy", "unit": r"\text{J}"},
            ],
        },
        {
            "label": "Torque & Equilibrium",
            "labelAr": "العزم والاتزان الدوراني",
            "labelEn": "Torque & Rotational Equilibrium",
            "tex": r"\tau = r F \sin\phi = |\vec{r}\times\vec{F}|,\qquad \sum \tau = 0",
            "whenAr": "موجب عكس عقارب الساعة وسالب مع عقارب الساعة؛ وعند الاتزان المجموع صفر.",
            "whenEn": "CCW positive, CW negative; net torque equals zero in equilibrium.",
            "variables": [
                {"symbol": r"\tau", "nameAr": "العزم", "nameEn": "Torque", "unit": r"\text{N}\cdot\text{m}"},
                {"symbol": r"\phi", "nameAr": "الزاوية بين r و F", "nameEn": "Angle between r and F", "unit": r"^\circ"},
            ],
        },
        {
            "label": "Rotational Dynamics, Work & Power",
            "labelAr": "نيوتن الثاني للدوران والشغل والقدرة",
            "labelEn": "Rotational Dynamics, Work & Power",
            "tex": r"\sum \tau = I\alpha,\qquad W = \tau\Delta\theta = \Delta K_R = \frac{1}{2}I(\omega_f^2 - \omega_i^2),\qquad P = \tau\omega",
            "whenAr": "النظير الدوراني لقانون نيوتن الثاني ونظرية الشغل والطاقة والقدرة.",
            "whenEn": "Rotational analog of F = ma, work-energy theorem, and instantaneous power.",
            "variables": [
                {"symbol": r"W,\ P", "nameAr": "الشغل والقدرة الدورانية", "nameEn": "Rotational work & power", "unit": r"\text{J},\ \text{W}"},
            ],
        },
    ],
}

SKILL_BILINGUAL_EXTRAS: dict[str, dict] = {
    "S1.1": {
        "conceptEn": "Check dimensional consistency by expressing physical quantities in base dimensions M (mass), L (length), and T (time).",
        "terms": [
            {"en": "Dimensionally consistent", "ar": "متجانس بُعدياً", "symbol": r"[LHS]=[RHS]", "unit": r"—"},
            {"en": "Density", "ar": "الكثافة", "symbol": r"\rho", "unit": r"\text{kg/m}^3"},
            {"en": "Spring constant", "ar": "ثابت النابض", "symbol": r"k", "unit": r"\text{N/m}\ (MT^{-2})"},
        ],
        "formulaCards": [
            {
                "labelAr": "أبعاد الكميات الميكانيكية",
                "labelEn": "Base Mechanical Dimensions",
                "tex": r"[v]=LT^{-1},\quad [a]=LT^{-2},\quad [F]=MLT^{-2},\quad [E]=ML^2T^{-2}",
                "variables": [
                    {"symbol": r"L", "nameAr": "الطول", "nameEn": "Length", "unit": r"\text{m}"},
                    {"symbol": r"M", "nameAr": "الكتلة", "nameEn": "Mass", "unit": r"\text{kg}"},
                    {"symbol": r"T", "nameAr": "الزمن", "nameEn": "Time", "unit": r"\text{s}"},
                ],
            }
        ],
    },
    "S1.2": {
        "conceptEn": "Convert between SI and non-SI units using chain conversion factors equal to 1, raising factors to powers for area or volume.",
        "terms": [
            {"en": "Conversion factor", "ar": "معامل التحويل", "symbol": r"3.6", "unit": r"\text{km/h} \to \text{m/s}"},
            {"en": "Mile / Foot / Inch", "ar": "ميل / قدم / بوصة", "symbol": r"\text{mi, ft, in}", "unit": r"\text{m, cm}"},
        ],
        "formulaCards": [
            {
                "labelAr": "معاملات التحويل الأساسية",
                "labelEn": "Standard Unit Factors",
                "tex": r"1\ \text{km/h} = \frac{5}{18}\ \text{m/s},\qquad 1\ \text{mi}=1609\ \text{m},\qquad 1\ \text{ft}=0.3048\ \text{m}",
                "variables": [
                    {"symbol": r"v", "nameAr": "السرعة", "nameEn": "Speed", "unit": r"\text{m/s}"},
                ],
            }
        ],
    },
    "S2.1": {
        "conceptEn": "Distinguish signed average velocity (displacement over time) from always-positive average speed (total path length over time).",
        "terms": [
            {"en": "Displacement", "ar": "الإزاحة (كمية متجهة)", "symbol": r"\Delta x = x_f - x_i", "unit": r"\text{m}"},
            {"en": "Average velocity", "ar": "السرعة المتجهة المتوسطة", "symbol": r"\bar{v}_x", "unit": r"\text{m/s}"},
            {"en": "Average speed", "ar": "السرعة القياسية المتوسطة", "symbol": r"\bar{v}_{\text{speed}}", "unit": r"\text{m/s}"},
        ],
        "formulaCards": [
            {
                "labelAr": "السرعة المتجهة مقابل القياسية",
                "labelEn": "Average Velocity vs. Speed",
                "tex": r"\bar{v}_x = \frac{x_f - x_i}{\Delta t},\qquad \bar{v}_{\text{speed}} = \frac{d_{\text{total}}}{\Delta t}",
                "variables": [
                    {"symbol": r"\Delta x", "nameAr": "الإزاحة", "nameEn": "Displacement", "unit": r"\text{m}"},
                    {"symbol": r"d_{\text{total}}", "nameAr": "المسافة الكلية", "nameEn": "Total distance", "unit": r"\text{m}"},
                    {"symbol": r"\Delta t", "nameAr": "الزمن الكلي", "nameEn": "Elapsed time", "unit": r"\text{s}"},
                ],
            }
        ],
    },
    "S2.2": {
        "conceptEn": "Find instantaneous velocity and acceleration as time derivatives of x(t) and v(t), or from graph slopes and areas.",
        "terms": [
            {"en": "Instantaneous velocity", "ar": "السرعة اللحظية", "symbol": r"v_x = dx/dt", "unit": r"\text{m/s}"},
            {"en": "Reverses direction", "ar": "يعكس اتجاهه", "symbol": r"v_x = 0", "unit": r"\text{m/s}"},
            {"en": "Slope / Area", "ar": "الميل / المساحة", "symbol": r"dv/dt,\ \int v\,dt", "unit": r"\text{m/s}^2,\ \text{m}"},
        ],
        "formulaCards": [
            {
                "labelAr": "المشتقات والتسارع المتوسط",
                "labelEn": "Derivatives & Graph Slopes",
                "tex": r"v_x(t) = \frac{dx}{dt},\qquad a_x(t) = \frac{dv_x}{dt},\qquad \bar{a}_x = \frac{\Delta v_x}{\Delta t}",
                "variables": [
                    {"symbol": r"v_x(t)", "nameAr": "دالة السرعة", "nameEn": "Velocity function", "unit": r"\text{m/s}"},
                    {"symbol": r"a_x(t)", "nameAr": "دالة التسارع", "nameEn": "Acceleration function", "unit": r"\text{m/s}^2"},
                ],
            }
        ],
    },
    "S2.3": {
        "conceptEn": "Solve 1D straight-line motion under constant acceleration using the three kinematic equations based on which variable is omitted.",
        "terms": [
            {"en": "Starts from rest", "ar": "يبدأ من السكون", "symbol": r"v_0 = 0", "unit": r"\text{m/s}"},
            {"en": "Comes to rest / stops", "ar": "يتوقف تماماً", "symbol": r"v = 0", "unit": r"\text{m/s}"},
            {"en": "Deceleration / braking", "ar": "تباطؤ (عكس الحركة)", "symbol": r"a_x < 0", "unit": r"\text{m/s}^2"},
        ],
        "formulaCards": [
            {
                "labelAr": "معادلات التسارع الثابت",
                "labelEn": "1D Constant-Acceleration Equations",
                "tex": r"v = v_0 + at,\qquad x - x_0 = v_0 t + \frac{1}{2}at^2,\qquad v^2 = v_0^2 + 2a(x - x_0)",
                "variables": [
                    {"symbol": r"v_0,\ v", "nameAr": "السرعة الابتدائية والنهائية", "nameEn": "Initial & final velocity", "unit": r"\text{m/s}"},
                    {"symbol": r"a", "nameAr": "التسارع الثابت", "nameEn": "Constant acceleration", "unit": r"\text{m/s}^2"},
                    {"symbol": r"x - x_0", "nameAr": "الإزاحة", "nameEn": "Displacement", "unit": r"\text{m}"},
                ],
            }
        ],
    },
    "S2.4": {
        "conceptEn": "Apply 1D constant-acceleration kinematics to vertical free fall where acceleration is always g = 9.8 m/s^2 downward.",
        "terms": [
            {"en": "Dropped from rest", "ar": "أُسقط من السكون", "symbol": r"v_{0y} = 0", "unit": r"\text{m/s}"},
            {"en": "Dropped from balloon", "ar": "أُسقط من منطاد متحرك", "symbol": r"v_{0y} = v_{\text{balloon}}", "unit": r"\text{m/s}"},
            {"en": "Highest point", "ar": "أقصى ارتفاع", "symbol": r"v_y = 0,\ a_y = -g", "unit": r"\text{m/s}^2"},
        ],
        "formulaCards": [
            {
                "labelAr": "قوانين السقوط الحر",
                "labelEn": "Free-Fall Kinematics",
                "tex": r"v_y = v_{0y} - gt,\qquad y - y_0 = v_{0y}t - \frac{1}{2}gt^2,\qquad v_y^2 = v_{0y}^2 - 2g(y-y_0)",
                "variables": [
                    {"symbol": r"y - y_0", "nameAr": "الإزاحة الرأسية", "nameEn": "Vertical displacement", "unit": r"\text{m}"},
                    {"symbol": r"g", "nameAr": "تسارع الجاذبية", "nameEn": "Gravity acceleration", "unit": r"9.8\ \text{m/s}^2"},
                ],
            }
        ],
    },
    "S3.1": {
        "conceptEn": "Convert between Cartesian coordinates (x, y) and polar coordinates (r, theta) measured counterclockwise from the +x axis.",
        "terms": [
            {"en": "Cartesian coordinates", "ar": "الإحداثيات الديكارتية", "symbol": r"(x, y)", "unit": r"\text{m}"},
            {"en": "Polar coordinates", "ar": "الإحداثيات القطبية", "symbol": r"(r, \theta)", "unit": r"\text{m},\ ^\circ"},
        ],
        "formulaCards": [
            {
                "labelAr": "التحويل الديكارتي والقطبي",
                "labelEn": "Cartesian <-> Polar",
                "tex": r"x = r\cos\theta,\quad y = r\sin\theta,\qquad r = \sqrt{x^2+y^2},\quad \theta = \tan^{-1}\!\left(\frac{y}{x}\right)",
                "variables": [
                    {"symbol": r"r", "nameAr": "البعد من الأصل", "nameEn": "Radial distance", "unit": r"\text{m}"},
                    {"symbol": r"\theta", "nameAr": "الزاوية من +x", "nameEn": "Polar angle", "unit": r"^\circ"},
                ],
            }
        ],
    },
    "S3.2": {
        "conceptEn": "Evaluate vector addition bounds, graphical polygon closure, and resultant magnitude from two vectors and the angle between them.",
        "terms": [
            {"en": "Resultant bounds", "ar": "حدود مقدار المحصلة", "symbol": r"[|A-B|,\ A+B]", "unit": r"—"},
            {"en": "Zero resultant", "ar": "محصلة صفرية", "symbol": r"\vec{A}+\vec{B}+\vec{C}=0", "unit": r"—"},
        ],
        "formulaCards": [
            {
                "labelAr": "قانون الجيب تمام لمحصلة متجهين",
                "labelEn": "Resultant Magnitude & Bounds",
                "tex": r"|\vec{A}+\vec{B}| = \sqrt{A^2 + B^2 + 2AB\cos\theta},\qquad |A-B| \le R \le A+B",
                "variables": [
                    {"symbol": r"\theta", "nameAr": "الزاوية بين الذيلين", "nameEn": "Angle between vectors", "unit": r"^\circ"},
                ],
            }
        ],
    },
    "S3.3": {
        "conceptEn": "Resolve vectors into i-hat, j-hat, k-hat components, add or subtract vectors componentwise, and recover resultant magnitude and direction.",
        "terms": [
            {"en": "Unit vectors", "ar": "متجهات الوحدة", "symbol": r"\hat{i},\ \hat{j},\ \hat{k}", "unit": r"\text{بلا وحدة}"},
            {"en": "East of North", "ar": "شرق الشمال (مقاسة من +y)", "symbol": r"x \leftrightarrow \sin\theta", "unit": r"^\circ"},
            {"en": "Resultant direction", "ar": "اتجاه المحصلة", "symbol": r"\theta_R", "unit": r"^\circ"},
        ],
        "formulaCards": [
            {
                "labelAr": "المركبات والمحصلة",
                "labelEn": "Components & Resultant",
                "tex": r"R_x = \sum A_i\cos\theta_i,\quad R_y = \sum A_i\sin\theta_i,\qquad R = \sqrt{R_x^2 + R_y^2}",
                "variables": [
                    {"symbol": r"R_x,\ R_y", "nameAr": "مركبتا المحصلة", "nameEn": "Resultant components", "unit": r"\text{حسب الكمية}"},
                    {"symbol": r"R", "nameAr": "مقدار المحصلة", "nameEn": "Resultant magnitude", "unit": r"\text{حسب الكمية}"},
                ],
            }
        ],
    },
    "S4.1": {
        "conceptEn": "Track 2D motion under constant acceleration vector a by solving x(t) and y(t) equations simultaneously through shared time t.",
        "terms": [
            {"en": "Position vector", "ar": "متجه الموضع", "symbol": r"\vec{r}(t)", "unit": r"\text{m}"},
            {"en": "Speed at instant t", "ar": "مقدار السرعة", "symbol": r"v = \sqrt{v_x^2 + v_y^2}", "unit": r"\text{m/s}"},
            {"en": "Distance from origin", "ar": "البُعد عن الأصل", "symbol": r"r = \sqrt{x^2 + y^2}", "unit": r"\text{m}"},
        ],
        "formulaCards": [
            {
                "labelAr": "معادلات المتجهات ثنائية البعد",
                "labelEn": "2D Vector Kinematics",
                "tex": r"\vec{v}(t) = \vec{v}_0 + \vec{a}t,\qquad \vec{r}(t) = \vec{r}_0 + \vec{v}_0 t + \frac{1}{2}\vec{a}t^2",
                "variables": [
                    {"symbol": r"\vec{v}_0,\ \vec{a}", "nameAr": "السرعة الابتدائية والتسارع", "nameEn": "Initial velocity & accel", "unit": r"\text{m/s},\ \text{m/s}^2"},
                ],
            }
        ],
    },
    "S4.2": {
        "conceptEn": "Analyze projectile trajectories by combining constant horizontal speed v_x = v_0 cos(theta_0) with free fall vertically.",
        "terms": [
            {"en": "Horizontal launch", "ar": "قذف أفقي", "symbol": r"\theta_0 = 0 \Rightarrow v_{0y}=0", "unit": r"^\circ"},
            {"en": "Maximum height", "ar": "أقصى ارتفاع", "symbol": r"H\ (v_y = 0)", "unit": r"\text{m}"},
            {"en": "Horizontal range", "ar": "المدى الأفقي", "symbol": r"R", "unit": r"\text{m}"},
        ],
        "formulaCards": [
            {
                "labelAr": "حركة المقذوفات",
                "labelEn": "Projectile Equations",
                "tex": r"x = (v_0\cos\theta_0)t,\qquad y = y_0 + (v_0\sin\theta_0)t - \frac{1}{2}gt^2,\qquad R = \frac{v_0^2\sin(2\theta_0)}{g}",
                "variables": [
                    {"symbol": r"v_0,\ \theta_0", "nameAr": "سرعة وزاوية الإطلاق", "nameEn": "Launch speed & angle", "unit": r"\text{m/s},\ ^\circ"},
                    {"symbol": r"R", "nameAr": "المدى الأفقي (نفس الارتفاع)", "nameEn": "Symmetric range", "unit": r"\text{m}"},
                ],
            }
        ],
    },
    "S4.3": {
        "conceptEn": "Compute inward centripetal acceleration a_c = v^2/r for uniform circular motion and relate speed to period T and frequency f.",
        "terms": [
            {"en": "Centripetal acceleration", "ar": "التسارع المركزي (نحو المركز)", "symbol": r"a_c", "unit": r"\text{m/s}^2"},
            {"en": "Period / Frequency", "ar": "الزمن الدوري / التردد", "symbol": r"T = 1/f", "unit": r"\text{s},\ \text{Hz}"},
        ],
        "formulaCards": [
            {
                "labelAr": "التسارع المركزي والسرعة المدارية",
                "labelEn": "Uniform Circular Motion",
                "tex": r"a_c = \frac{v^2}{r} = \frac{4\pi^2 r}{T^2},\qquad v = \frac{2\pi r}{T} = 2\pi r f",
                "variables": [
                    {"symbol": r"r", "nameAr": "نصف القطر", "nameEn": "Radius", "unit": r"\text{m}"},
                    {"symbol": r"T,\ f", "nameAr": "الزمن الدوري والتردد", "nameEn": "Period & frequency", "unit": r"\text{s},\ \text{Hz}"},
                ],
            }
        ],
    },
    "S4.4": {
        "conceptEn": "Combine perpendicular radial acceleration (v^2/r) and tangential acceleration (dv/dt) into total acceleration magnitude for non-uniform circular motion.",
        "terms": [
            {"en": "Radial component", "ar": "المركبة القطرية", "symbol": r"a_r = v^2/r", "unit": r"\text{m/s}^2"},
            {"en": "Tangential component", "ar": "المركبة المماسية", "symbol": r"a_t = dv/dt", "unit": r"\text{m/s}^2"},
        ],
        "formulaCards": [
            {
                "labelAr": "التسارع القطبي والمماسي والكلي",
                "labelEn": "Radial + Tangential Acceleration",
                "tex": r"a_r = \frac{v^2}{r},\qquad a_t = \frac{dv}{dt},\qquad a = \sqrt{a_r^2 + a_t^2}",
                "variables": [
                    {"symbol": r"a", "nameAr": "مقدار التسارع الكلي", "nameEn": "Total acceleration", "unit": r"\text{m/s}^2"},
                ],
            }
        ],
    },
    "S5.1": {
        "conceptEn": "Apply Newton's laws of inertia, net force sum F = ma, and action-reaction pairs to find mass, weight, net force, or acceleration.",
        "terms": [
            {"en": "Net / resultant force", "ar": "محصلة القوى", "symbol": r"\sum\vec{F}", "unit": r"\text{N}"},
            {"en": "Weight vs Mass", "ar": "الوزن مقابل الكتلة", "symbol": r"F_g = mg", "unit": r"\text{N}\ \text{vs}\ \text{kg}"},
        ],
        "formulaCards": [
            {
                "labelAr": "قانون نيوتن الثاني",
                "labelEn": "Newton's Second Law",
                "tex": r"\sum\vec{F} = m\vec{a},\qquad F_{\text{net}} = \sqrt{(\sum F_x)^2 + (\sum F_y)^2}",
                "variables": [
                    {"symbol": r"m", "nameAr": "الكتلة", "nameEn": "Mass", "unit": r"\text{kg}"},
                    {"symbol": r"\vec{a}", "nameAr": "التسارع", "nameEn": "Acceleration", "unit": r"\text{m/s}^2"},
                ],
            }
        ],
    },
    "S5.2": {
        "conceptEn": "Determine apparent weight (scale normal force n or cable tension T) in accelerating elevators and under vertical angled forces.",
        "terms": [
            {"en": "Apparent weight", "ar": "الوزن الظاهري (قراءة الميزان)", "symbol": r"n\ \text{or}\ T", "unit": r"\text{N}"},
            {"en": "Accelerates upward / downward", "ar": "يتسارع للأعلى / للأسفل", "symbol": r"a_y > 0 / a_y < 0", "unit": r"\text{m/s}^2"},
        ],
        "formulaCards": [
            {
                "labelAr": "الوزن الظاهري في المصعد",
                "labelEn": "Elevator Apparent Weight",
                "tex": r"n - mg = ma_y \implies n = m(g + a_y),\qquad T = m(g + a_y)",
                "variables": [
                    {"symbol": r"n", "nameAr": "القوة العمودية (الميزان)", "nameEn": "Scale normal force", "unit": r"\text{N}"},
                    {"symbol": r"a_y", "nameAr": "التسارع الرأسي", "nameEn": "Vertical acceleration", "unit": r"\text{m/s}^2"},
                ],
            }
        ],
    },
    "S5.3": {
        "conceptEn": "Solve static equilibrium (net force zero along x and y) for suspended weights, angled cables, and knots.",
        "terms": [
            {"en": "Static equilibrium", "ar": "الاتزان السكوني", "symbol": r"\sum F_x = 0,\ \sum F_y = 0", "unit": r"\text{N}"},
            {"en": "Tension in cord", "ar": "الشد في الحبل", "symbol": r"T_1,\ T_2", "unit": r"\text{N}"},
        ],
        "formulaCards": [
            {
                "labelAr": "شرطا الاتزان للقوى",
                "labelEn": "Force Equilibrium Conditions",
                "tex": r"\sum F_x = 0,\qquad \sum F_y = 0,\qquad T_1\sin\alpha + T_2\sin\beta = mg",
                "variables": [
                    {"symbol": r"T_1,\ T_2", "nameAr": "قوتا الشد", "nameEn": "Cable tensions", "unit": r"\text{N}"},
                ],
            }
        ],
    },
    "S5.4": {
        "conceptEn": "Solve coupled blocks on frictionless horizontal planes, smooth inclines, and Atwood pulleys using shared acceleration and cord tension.",
        "terms": [
            {"en": "Frictionless / smooth", "ar": "أملس (بدون احتكاك)", "symbol": r"f_k = 0", "unit": r"\text{N}"},
            {"en": "Incline angle", "ar": "زاوية السطح المائل", "symbol": r"\theta", "unit": r"^\circ"},
            {"en": "Atwood machine", "ar": "آلة أتوود (بكرة)", "symbol": r"T", "unit": r"\text{N}"},
        ],
        "formulaCards": [
            {
                "labelAr": "تسارع الأنظمة الملساء المترابطة",
                "labelEn": "Smooth Inclines & Atwood Systems",
                "tex": r"a = \frac{F_{\text{net}}}{m_1 + m_2},\qquad a_{\text{incline}} = g\sin\theta,\qquad a_{\text{Atwood}} = \frac{m_2 - m_1}{m_1 + m_2}g",
                "variables": [
                    {"symbol": r"m_1,\ m_2", "nameAr": "كتلتا النظام", "nameEn": "System masses", "unit": r"\text{kg}"},
                    {"symbol": r"a", "nameAr": "التسارع المشترك", "nameEn": "Shared acceleration", "unit": r"\text{m/s}^2"},
                ],
            }
        ],
    },
    "S5.5": {
        "conceptEn": "Model static friction (threshold of motion) and kinetic friction (during sliding) on horizontal and inclined rough surfaces.",
        "terms": [
            {"en": "On the verge of moving", "ar": "على وشك الحركة", "symbol": r"f_s = \mu_s n", "unit": r"\text{N}"},
            {"en": "Rough surface", "ar": "سطح خشن", "symbol": r"\mu_k n", "unit": r"\text{N}"},
            {"en": "Constant speed", "ar": "سرعة ثابتة", "symbol": r"a = 0 \Rightarrow F = f_k", "unit": r"\text{N}"},
        ],
        "formulaCards": [
            {
                "labelAr": "الاحتكاك السكوني والحركي",
                "labelEn": "Static & Kinetic Friction",
                "tex": r"f_{s,\max} = \mu_s n,\qquad f_k = \mu_k n,\qquad n_{\text{incline}} = mg\cos\theta",
                "variables": [
                    {"symbol": r"\mu_s,\ \mu_k", "nameAr": "معاملا الاحتكاك", "nameEn": "Friction coefficients", "unit": r"\text{بلا وحدة}"},
                    {"symbol": r"n", "nameAr": "القوة العمودية", "nameEn": "Normal force", "unit": r"\text{N}"},
                ],
            }
        ],
    },
    "S6.1": {
        "conceptEn": "Apply centripetal force F_c = mv^2/r to flat curves with friction, frictionless banked curves, and conical pendulums.",
        "terms": [
            {"en": "Flat curve", "ar": "منعطف أفقي", "symbol": r"v_{\max}=\sqrt{\mu_s gr}", "unit": r"\text{m/s}"},
            {"en": "Banked curve", "ar": "منعطف مائل", "symbol": r"\tan\theta = v^2/rg", "unit": r"^\circ"},
            {"en": "Conical pendulum", "ar": "بندول مخروطي", "symbol": r"T\sin\theta = mv^2/r", "unit": r"\text{N}"},
        ],
        "formulaCards": [
            {
                "labelAr": "المنعطفات الأفقية والمائلة",
                "labelEn": "Flat & Banked Curves",
                "tex": r"v_{\max} = \sqrt{\mu_s g r},\qquad \tan\theta = \frac{v^2}{r g},\qquad F_c = \frac{m v^2}{r}",
                "variables": [
                    {"symbol": r"r", "nameAr": "نصف قطر المنعطف", "nameEn": "Curve radius", "unit": r"\text{m}"},
                    {"symbol": r"\theta", "nameAr": "زاوية الميل", "nameEn": "Banking angle", "unit": r"^\circ"},
                ],
            }
        ],
    },
    "S6.2": {
        "conceptEn": "Solve tension, normal force, and minimum critical speed at bottom and top points of vertical circular loops and hills.",
        "terms": [
            {"en": "Lowest point (bottom)", "ar": "أخفض نقطة (القاع)", "symbol": r"T_{\text{bot}} = mg + mv^2/r", "unit": r"\text{N}"},
            {"en": "Highest point (top)", "ar": "أعلى نقطة (القمة)", "symbol": r"T_{\text{top}} = mv^2/r - mg", "unit": r"\text{N}"},
            {"en": "Minimum speed at top", "ar": "أدنى سرعة عند القمة", "symbol": r"v_{\min}=\sqrt{gr}", "unit": r"\text{m/s}"},
        ],
        "formulaCards": [
            {
                "labelAr": "الشد والسرعة الحرجة في الدائرة الرأسية",
                "labelEn": "Vertical Circle Tensions",
                "tex": r"T_{\text{bot}} - mg = \frac{mv^2}{r},\qquad T_{\text{top}} + mg = \frac{mv^2}{r},\qquad v_{\min} = \sqrt{gr}",
                "variables": [
                    {"symbol": r"r", "nameAr": "نصف قطر الحلقة / الحبل", "nameEn": "Loop radius / cord length", "unit": r"\text{m}"},
                ],
            }
        ],
    },
    "S7.1": {
        "conceptEn": "Compute work done by a constant force via W = Fd cos(theta) or dot product F · dr, and find the angle between two vectors.",
        "terms": [
            {"en": "Work done", "ar": "الشغل المبذول", "symbol": r"W", "unit": r"\text{J}"},
            {"en": "Dot (scalar) product", "ar": "الضرب القياسي", "symbol": r"\vec{A}\cdot\vec{B}", "unit": r"\text{كمية قياسية}"},
        ],
        "formulaCards": [
            {
                "labelAr": "شغل القوة الثابتة والضرب القياسي",
                "labelEn": "Constant Work & Dot Product",
                "tex": r"W = Fd\cos\theta,\qquad \vec{A}\cdot\vec{B} = A_x B_x + A_y B_y + A_z B_z = AB\cos\theta",
                "variables": [
                    {"symbol": r"F,\ d", "nameAr": "القوة والإزاحة", "nameEn": "Force & displacement", "unit": r"\text{N},\ \text{m}"},
                    {"symbol": r"\theta", "nameAr": "الزاوية بينهما", "nameEn": "Included angle", "unit": r"^\circ"},
                ],
            }
        ],
    },
    "S7.2": {
        "conceptEn": "Calculate work of position-varying forces from F(x) integrals or graph area, and evaluate Hooke's law spring force and work.",
        "terms": [
            {"en": "Area under F-x graph", "ar": "المساحة تحت منحنى القوة والموقع", "symbol": r"W = \int F_x\,dx", "unit": r"\text{J}"},
            {"en": "Spring constant", "ar": "ثابت النابض", "symbol": r"k", "unit": r"\text{N/m}"},
        ],
        "formulaCards": [
            {
                "labelAr": "شغل القوة المتغيرة والنابض",
                "labelEn": "Varying-Force & Spring Work",
                "tex": r"W = \int_{x_i}^{x_f} F_x\,dx,\qquad W_s = \frac{1}{2}kx_i^2 - \frac{1}{2}kx_f^2",
                "variables": [
                    {"symbol": r"k", "nameAr": "ثابت مرونة النابض", "nameEn": "Spring constant", "unit": r"\text{N/m}"},
                    {"symbol": r"x_i,\ x_f", "nameAr": "موضع البداية والنهاية", "nameEn": "Initial & final position", "unit": r"\text{m}"},
                ],
            }
        ],
    },
    "S7.3": {
        "conceptEn": "Relate total net work directly to change in kinetic energy: W_net = Delta K = 1/2 m v_f^2 - 1/2 m v_i^2.",
        "terms": [
            {"en": "Kinetic energy", "ar": "الطاقة الحركية", "symbol": r"K = \frac{1}{2}mv^2", "unit": r"\text{J}"},
            {"en": "Net work", "ar": "الشغل المحصل الكلي", "symbol": r"W_{\text{net}} = \Delta K", "unit": r"\text{J}"},
        ],
        "formulaCards": [
            {
                "labelAr": "نظرية الشغل والطاقة الحركية",
                "labelEn": "Work–Kinetic Energy Theorem",
                "tex": r"W_{\text{net}} = \Delta K = \frac{1}{2}mv_f^2 - \frac{1}{2}mv_i^2",
                "variables": [
                    {"symbol": r"m,\ v_i,\ v_f", "nameAr": "الكتلة والسرعتان", "nameEn": "Mass, initial & final speed", "unit": r"\text{kg},\ \text{m/s}"},
                ],
            }
        ],
    },
    "S7.4": {
        "conceptEn": "Calculate average power W / dt and instantaneous power F · v (Section 7.8), converting between Watts (W) and horsepower (hp).",
        "terms": [
            {"en": "Average power", "ar": "القدرة المتوسطة", "symbol": r"P_{\text{avg}} = W/\Delta t", "unit": r"\text{W}"},
            {"en": "Instantaneous power", "ar": "القدرة اللحظية", "symbol": r"P = Fv\cos\theta", "unit": r"\text{W}"},
            {"en": "Horsepower", "ar": "حصان ميكانيكي", "symbol": r"1\ \text{hp} = 746\ \text{W}", "unit": r"\text{hp}"},
        ],
        "formulaCards": [
            {
                "labelAr": "القدرة الميكانيكية",
                "labelEn": "Mechanical Power (Sec. 7.8)",
                "tex": r"P_{\text{avg}} = \frac{W}{\Delta t},\qquad P = \vec{F}\cdot\vec{v},\qquad 1\ \text{hp} = 746\ \text{W}",
                "variables": [
                    {"symbol": r"P", "nameAr": "القدرة", "nameEn": "Power", "unit": r"\text{W}\ (\text{J/s})"},
                    {"symbol": r"\Delta t", "nameAr": "الزمن", "nameEn": "Time interval", "unit": r"\text{s}"},
                ],
            }
        ],
    },
    "S8.1": {
        "conceptEn": "Conserve mechanical energy K + U_g + U_s between two points whenever friction and external dissipative forces are absent.",
        "terms": [
            {"en": "Isolated / frictionless", "ar": "معزول / أملس", "symbol": r"E_i = E_f", "unit": r"\text{J}"},
            {"en": "Gravitational / Spring PE", "ar": "طاقة الوضع الجاذبية / المرونية", "symbol": r"U_g,\ U_s", "unit": r"\text{J}"},
        ],
        "formulaCards": [
            {
                "labelAr": "حفظ الطاقة الميكانيكية",
                "labelEn": "Mechanical Energy Conservation",
                "tex": r"\frac{1}{2}mv_i^2 + mgy_i + \frac{1}{2}kx_i^2 = \frac{1}{2}mv_f^2 + mgy_f + \frac{1}{2}kx_f^2",
                "variables": [
                    {"symbol": r"y,\ x", "nameAr": "الارتفاع وانضغاط النابض", "nameEn": "Height & spring stretch", "unit": r"\text{m}"},
                ],
            }
        ],
    },
    "S8.2": {
        "conceptEn": "Account for mechanical energy lost to kinetic friction using Delta K + Delta U = -f_k d.",
        "terms": [
            {"en": "Nonconservative work", "ar": "شغل القوة غير المحافظة", "symbol": r"W_{\text{nc}} = -f_k d", "unit": r"\text{J}"},
            {"en": "Energy lost by friction", "ar": "الطاقة المفقودة بالاحتكاك", "symbol": r"f_k d", "unit": r"\text{J}"},
        ],
        "formulaCards": [
            {
                "labelAr": "تغير الطاقة الميكانيكية مع الاحتكاك",
                "labelEn": "Energy Balance with Friction",
                "tex": r"(K_f + U_f) - (K_i + U_i) = -f_k d,\qquad d_{\text{incline}} = \frac{h}{\sin\theta}",
                "variables": [
                    {"symbol": r"f_k", "nameAr": "الاحتكاك الحركي", "nameEn": "Kinetic friction force", "unit": r"\text{N}"},
                    {"symbol": r"d", "nameAr": "مسافة المسار الخشن", "nameEn": "Rough path length", "unit": r"\text{m}"},
                ],
            }
        ],
    },
    "S8.3": {
        "conceptEn": "Find conservative force F_x = -dU/dx from potential energy function U(x) and locate equilibrium points where dU/dx = 0.",
        "terms": [
            {"en": "Conservative force", "ar": "القوة المحافظة", "symbol": r"F_x = -dU/dx", "unit": r"\text{N}"},
            {"en": "Equilibrium position", "ar": "نقطة الاتزان", "symbol": r"F_x = 0", "unit": r"\text{m}"},
        ],
        "formulaCards": [
            {
                "labelAr": "العلاقة بين القوة وطاقة الوضع",
                "labelEn": "Conservative Force & U(x)",
                "tex": r"F_x = -\frac{dU(x)}{dx},\qquad \Delta U = -\int_{x_i}^{x_f} F_x\,dx",
                "variables": [
                    {"symbol": r"U(x)", "nameAr": "دالة طاقة الوضع", "nameEn": "Potential energy function", "unit": r"\text{J}"},
                    {"symbol": r"F_x", "nameAr": "القوة", "nameEn": "Force along x", "unit": r"\text{N}"},
                ],
            }
        ],
    },
    "S9.1": {
        "conceptEn": "Compute vector linear momentum p = mv, impulse I = Delta p (especially rebounds), average impact force, and F-t graph area.",
        "terms": [
            {"en": "Linear momentum", "ar": "كمية الحركة الخطية", "symbol": r"\vec{p} = m\vec{v}", "unit": r"\text{kg}\cdot\text{m/s}"},
            {"en": "Impulse / Rebounds", "ar": "الدفع / الارتداد", "symbol": r"I = m(v_f - v_i)", "unit": r"\text{N}\cdot\text{s}"},
            {"en": "Average force", "ar": "متوسط القوة", "symbol": r"F_{\text{avg}} = I/\Delta t", "unit": r"\text{N}"},
        ],
        "formulaCards": [
            {
                "labelAr": "الزخم والدفع والطاقة الحركية",
                "labelEn": "Momentum, Impulse & K-p Link",
                "tex": r"\vec{p} = m\vec{v},\qquad \vec{I} = \Delta\vec{p} = \vec{F}_{\text{avg}}\Delta t,\qquad K = \frac{p^2}{2m}",
                "variables": [
                    {"symbol": r"\vec{I}", "nameAr": "الدفع (مساحة F-t)", "nameEn": "Impulse", "unit": r"\text{N}\cdot\text{s}"},
                    {"symbol": r"\Delta t", "nameAr": "زمن التلامس", "nameEn": "Contact duration", "unit": r"\text{s}"},
                ],
            }
        ],
    },
    "S9.2": {
        "conceptEn": "Use momentum conservation for perfectly inelastic (sticking) collisions, explosions/recoil, and ballistic pendulums.",
        "terms": [
            {"en": "Sticks together / embedded", "ar": "يلتحمان / تستقر داخله", "symbol": r"(m_1 + m_2)v_f", "unit": r"—"},
            {"en": "Recoil", "ar": "الارتداد", "symbol": r"m_1 v_1 + m_2 v_2 = 0", "unit": r"—"},
        ],
        "formulaCards": [
            {
                "labelAr": "التصادم غير المرن والارتداد",
                "labelEn": "Inelastic Collision & Recoil",
                "tex": r"m_1 v_{1i} + m_2 v_{2i} = (m_1 + m_2)v_f,\qquad m_1 v_{1f} + m_2 v_{2f} = 0",
                "variables": [
                    {"symbol": r"v_f", "nameAr": "السرعة المشتركة", "nameEn": "Combined velocity", "unit": r"\text{m/s}"},
                ],
            }
        ],
    },
    "S9.3": {
        "conceptEn": "Solve 1D elastic collisions conserving both momentum and kinetic energy using the relative-velocity relation.",
        "terms": [
            {"en": "Elastic collision", "ar": "تصادم مرن (تُحفظ الطاقة والزخم)", "symbol": r"K_i = K_f", "unit": r"\text{J}"},
            {"en": "Relative speed reverses", "ar": "تنعكس السرعة النسبية", "symbol": r"v_{1i}-v_{2i}=-(v_{1f}-v_{2f})", "unit": r"\text{m/s}"},
        ],
        "formulaCards": [
            {
                "labelAr": "التصادم المرن في بُعد واحد",
                "labelEn": "1D Elastic Collision Equations",
                "tex": r"m_1 v_{1i} + m_2 v_{2i} = m_1 v_{1f} + m_2 v_{2f},\qquad v_{1i} - v_{2i} = -(v_{1f} - v_{2f})",
                "variables": [
                    {"symbol": r"v_{1f},\ v_{2f}", "nameAr": "السرعتان بعد التصادم", "nameEn": "Post-collision velocities", "unit": r"\text{m/s}"},
                ],
            }
        ],
    },
    "S9.4": {
        "conceptEn": "Conserve x-momentum and y-momentum independently in glancing 2D collisions and multi-piece explosions.",
        "terms": [
            {"en": "Glancing / 2D collision", "ar": "تصادم في بُعدين", "symbol": r"p_x,\ p_y\ \text{ثابتان}", "unit": r"\text{kg}\cdot\text{m/s}"},
        ],
        "formulaCards": [
            {
                "labelAr": "حفظ الزخم في بُعدين",
                "labelEn": "2D Momentum Components",
                "tex": r"\sum p_{xi} = \sum p_{xf},\qquad \sum p_{yi} = \sum p_{yf}",
                "variables": [
                    {"symbol": r"p_x,\ p_y", "nameAr": "المركبتان الأفقية والرأسية للزخم", "nameEn": "x & y momentum components", "unit": r"\text{kg}\cdot\text{m/s}"},
                ],
            }
        ],
    },
    "S10.1": {
        "conceptEn": "Analyze constant angular acceleration rotation in radians and link angular quantities to linear tangential speed and acceleration.",
        "terms": [
            {"en": "Revolutions / rpm", "ar": "دورات / دورة بالدقيقة", "symbol": r"1\text{ rev}=2\pi\text{ rad}", "unit": r"\text{rad/s}"},
            {"en": "Angular acceleration", "ar": "التسارع الزاوي", "symbol": r"\alpha", "unit": r"\text{rad/s}^2"},
        ],
        "formulaCards": [
            {
                "labelAr": "الكينماتيكا الدورانية والربط الخطي",
                "labelEn": "Rotational Kinematics & v=rw",
                "tex": r"\omega = \omega_0 + \alpha t,\qquad \Delta\theta = \omega_0 t + \frac{1}{2}\alpha t^2,\qquad v = r\omega,\quad a_t = r\alpha",
                "variables": [
                    {"symbol": r"\omega,\ \alpha", "nameAr": "السرعة والتسارع الزاوي", "nameEn": "Angular velocity & accel", "unit": r"\text{rad/s},\ \text{rad/s}^2"},
                ],
            }
        ],
    },
    "S10.2": {
        "conceptEn": "Compute moment of inertia I = Sum m_i r_i^2 (or standard rigid-body formulas) and rotational kinetic energy K_R = 1/2 I omega^2.",
        "terms": [
            {"en": "Moment of inertia", "ar": "عزم القصور الذاتي", "symbol": r"I = \sum m_i r_i^2", "unit": r"\text{kg}\cdot\text{m}^2"},
            {"en": "Rotational kinetic energy", "ar": "الطاقة الحركية الدورانية", "symbol": r"K_R = \frac{1}{2}I\omega^2", "unit": r"\text{J}"},
        ],
        "formulaCards": [
            {
                "labelAr": "عزم القصور الذاتي والطاقة الدورانية",
                "labelEn": "Moment of Inertia & Rot. KE",
                "tex": r"I = \sum m_i r_i^2,\qquad I_{\text{disk}}=\frac{1}{2}MR^2,\qquad K_R = \frac{1}{2}I\omega^2",
                "variables": [
                    {"symbol": r"r_i", "nameAr": "البعد العمودي عن المحور", "nameEn": "Perpendicular axis distance", "unit": r"\text{m}"},
                    {"symbol": r"I", "nameAr": "عزم القصور", "nameEn": "Moment of inertia", "unit": r"\text{kg}\cdot\text{m}^2"},
                ],
            }
        ],
    },
    "S10.3": {
        "conceptEn": "Calculate signed torque tau = r F sin(phi) about a pivot axis and enforce sum of torques = 0 for rotational balance.",
        "terms": [
            {"en": "Torque / Lever arm", "ar": "العزم / ذراع القوة", "symbol": r"\tau = r F\sin\phi", "unit": r"\text{N}\cdot\text{m}"},
            {"en": "Seesaw / balance", "ar": "أرجوحة / اتزان", "symbol": r"\sum \tau = 0", "unit": r"\text{N}\cdot\text{m}"},
        ],
        "formulaCards": [
            {
                "labelAr": "العزم والاتزان الدوراني",
                "labelEn": "Torque & Balance",
                "tex": r"\tau = r F\sin\phi = |\vec{r}\times\vec{F}|,\qquad \sum \tau = 0",
                "variables": [
                    {"symbol": r"r", "nameAr": "المسافة من محور الدوران", "nameEn": "Pivot distance", "unit": r"\text{m}"},
                    {"symbol": r"\phi", "nameAr": "الزاوية بين r و F", "nameEn": "Angle between r & F", "unit": r"^\circ"},
                ],
            }
        ],
    },
    "S10.4": {
        "conceptEn": "Apply Newton's second law for rotation (Sum tau = I alpha), rotational work W = tau Delta theta = Delta K_R, and rotational power P = tau omega.",
        "terms": [
            {"en": "Net torque law", "ar": "قانون نيوتن الثاني للدوران", "symbol": r"\sum\tau = I\alpha", "unit": r"\text{N}\cdot\text{m}"},
            {"en": "Rotational work & power", "ar": "الشغل والقدرة الدورانية", "symbol": r"W=\tau\Delta\theta,\ P=\tau\omega", "unit": r"\text{J},\ \text{W}"},
        ],
        "formulaCards": [
            {
                "labelAr": "ديناميكا الدوران والشغل والقدرة",
                "labelEn": "Rotational Dynamics, Work & Power",
                "tex": r"\sum\tau = I\alpha,\qquad W = \tau\Delta\theta = \frac{1}{2}I(\omega_f^2 - \omega_i^2),\qquad P = \tau\omega",
                "variables": [
                    {"symbol": r"\alpha", "nameAr": "التسارع الزاوي", "nameEn": "Angular acceleration", "unit": r"\text{rad/s}^2"},
                    {"symbol": r"\tau", "nameAr": "العزم المؤثر", "nameEn": "Applied torque", "unit": r"\text{N}\cdot\text{m}"},
                ],
            }
        ],
    },
}
