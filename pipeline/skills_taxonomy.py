#!/usr/bin/env python3
"""Official 1448 PHYS 103 (Serway 6th Ed.) 10-chapter syllabus & 35-skill taxonomy."""

OFFICIAL_CHAPTERS = [
    {
        "id": "ch1",
        "code": "Ch. 1",
        "scope": "mid1",
        "sections": "1.1, 1.4, 1.5",
        "hours": 2,
        "titleAr": "القياس والوحدات",
        "titleEn": "Physics and Measurement",
        "formulas": [
            {"label": "Dimensions", "tex": r"[L],\ [M],\ [T],\quad [v] = L T^{-1},\ [a] = L T^{-2},\ [F] = M L T^{-2},\ [E] = M L^2 T^{-2}"},
            {"label": "Speed Conversion", "tex": r"1\ \text{km/h} = \frac{1000}{3600}\ \text{m/s} = \frac{5}{18}\ \text{m/s}"},
            {"label": "Length & Mass", "tex": r"1\ \text{mi} = 1609\ \text{m},\quad 1\ \text{in} = 2.54\ \text{cm},\quad 1\ \text{ft} = 0.3048\ \text{m}"},
        ],
    },
    {
        "id": "ch2",
        "code": "Ch. 2",
        "scope": "mid1",
        "sections": "2.1–2.3, 2.5, 2.6",
        "hours": 4,
        "titleAr": "الحركة في بُعد واحد",
        "titleEn": "Motion in One Dimension",
        "formulas": [
            {"label": "Average & Instantaneous", "tex": r"\bar{v}_x = \frac{\Delta x}{\Delta t},\qquad v_x = \frac{dx}{dt},\qquad a_x = \frac{dv_x}{dt} = \frac{d^2x}{dt^2}"},
            {"label": "Velocity-Time", "tex": r"v_x = v_{x0} + a_x t"},
            {"label": "Position-Time", "tex": r"x - x_0 = v_{x0} t + \frac{1}{2} a_x t^2"},
            {"label": "Timeless", "tex": r"v_x^2 = v_{x0}^2 + 2 a_x (x - x_0)"},
            {"label": "Free Fall", "tex": r"g = 9.8\ \text{m/s}^2,\qquad t_{\text{top}} = \frac{v_0}{g},\qquad h_{\max} = \frac{v_0^2}{2g}"},
        ],
    },
    {
        "id": "ch3",
        "code": "Ch. 3",
        "scope": "mid1",
        "sections": "3.1–3.4",
        "hours": 4,
        "titleAr": "المتجهات",
        "titleEn": "Vectors",
        "formulas": [
            {"label": "Polar <-> Cartesian", "tex": r"x = r\cos\theta,\quad y = r\sin\theta,\qquad r = \sqrt{x^2 + y^2},\quad \tan\theta = \frac{y}{x}"},
            {"label": "Components", "tex": r"A_x = A\cos\theta,\qquad A_y = A\sin\theta,\qquad \vec{A} = A_x\hat{i} + A_y\hat{j} + A_z\hat{k}"},
            {"label": "Resultant", "tex": r"\vec{R} = \vec{A} + \vec{B},\qquad |\vec{R}| = \sqrt{R_x^2 + R_y^2 + R_z^2}"},
        ],
    },
    {
        "id": "ch4",
        "code": "Ch. 4",
        "scope": "mid1",
        "sections": "4.1–4.5",
        "hours": 4,
        "titleAr": "الحركة في بُعدين",
        "titleEn": "Motion in Two Dimensions",
        "formulas": [
            {"label": "2D Constant a", "tex": r"\vec{v}_f = \vec{v}_i + \vec{a} t,\qquad \vec{r}_f = \vec{r}_i + \vec{v}_i t + \frac{1}{2}\vec{a} t^2"},
            {"label": "Projectile Motion", "tex": r"x = v_{0x} t,\qquad y = y_0 + v_{0y} t - \frac{1}{2} g t^2,\qquad R = \frac{v_0^2 \sin(2\theta_0)}{g}"},
            {"label": "Centripetal & Total a", "tex": r"a_c = \frac{v^2}{r} = \frac{4\pi^2 r}{T^2},\qquad a = \sqrt{a_r^2 + a_t^2}"},
        ],
    },
    {
        "id": "ch5",
        "code": "Ch. 5",
        "scope": "mid2",
        "sections": "5.1–5.8",
        "hours": 6,
        "titleAr": "قوانين نيوتن",
        "titleEn": "The Laws of Motion",
        "formulas": [
            {"label": "Second Law & Weight", "tex": r"\sum \vec{F} = m \vec{a},\qquad F_g = m g"},
            {"label": "Elevator & Equilibrium", "tex": r"T - m g = m a_y,\qquad \sum F_x = 0,\quad \sum F_y = 0"},
            {"label": "Incline & Atwood", "tex": r"F_{\parallel} = m g \sin\theta,\qquad n = m g \cos\theta,\qquad a = \frac{m_2 - m_1}{m_1 + m_2} g"},
            {"label": "Friction", "tex": r"f_{s,\max} = \mu_s n,\qquad f_k = \mu_k n"},
        ],
    },
    {
        "id": "ch6",
        "code": "Ch. 6",
        "scope": "mid2",
        "sections": "6.1",
        "hours": 2,
        "titleAr": "الحركة الدائرية وتطبيقات نيوتن",
        "titleEn": "Circular Motion & Newton Applications",
        "formulas": [
            {"label": "Centripetal Force", "tex": r"\sum F_r = m a_c = \frac{m v^2}{r}"},
            {"label": "Flat & Banked Curve", "tex": r"v_{\max} = \sqrt{\mu_s g r},\qquad \tan\theta = \frac{v^2}{r g}"},
            {"label": "Vertical Circle", "tex": r"T_{\text{bot}} - m g = \frac{m v^2}{r},\qquad T_{\text{top}} + m g = \frac{m v^2}{r}"},
        ],
    },
    {
        "id": "ch7",
        "code": "Ch. 7",
        "scope": "mid2",
        "sections": "7.2–7.8",
        "hours": 4,
        "titleAr": "الشغل والطاقة والقدرة",
        "titleEn": "Energy and Energy Transfer",
        "formulas": [
            {"label": "Work & Dot Product", "tex": r"W = \vec{F}\cdot\vec{d} = F d \cos\theta,\qquad \vec{A}\cdot\vec{B} = A_x B_x + A_y B_y + A_z B_z = A B \cos\theta"},
            {"label": "Variable & Spring Work", "tex": r"W = \int_{x_i}^{x_f} F_x\,dx,\qquad W_s = \frac{1}{2}k x_i^2 - \frac{1}{2}k x_f^2"},
            {"label": "Work-KE Theorem", "tex": r"W_{\text{net}} = \Delta K = \frac{1}{2}m v_f^2 - \frac{1}{2}m v_i^2"},
            {"label": "Power (7.8)", "tex": r"P_{\text{avg}} = \frac{W}{\Delta t},\qquad P = \vec{F}\cdot\vec{v},\qquad 1\ \text{hp} = 746\ \text{W}"},
        ],
    },
    {
        "id": "ch8",
        "code": "Ch. 8",
        "scope": "mid2",
        "sections": "8.1–8.5",
        "hours": 4,
        "titleAr": "طاقة الوضع وحفظ الطاقة",
        "titleEn": "Potential Energy & Conservation",
        "formulas": [
            {"label": "Mechanical Conservation", "tex": r"K_i + U_i = K_f + U_f,\qquad U_g = m g y,\qquad U_s = \frac{1}{2}k x^2"},
            {"label": "Nonconservative Loss", "tex": r"\Delta E_{\text{mech}} = \Delta K + \Delta U = -f_k d = W_{\text{nc}}"},
            {"label": "Conservative Force", "tex": r"F_x = -\frac{dU(x)}{dx}"},
        ],
    },
    {
        "id": "ch9",
        "code": "Ch. 9",
        "scope": "final",
        "sections": "9.1–9.4",
        "hours": 5,
        "titleAr": "كمية الحركة والتصادمات",
        "titleEn": "Linear Momentum and Collisions",
        "formulas": [
            {"label": "Momentum & Impulse", "tex": r"\vec{p} = m\vec{v},\qquad \vec{I} = \Delta\vec{p} = \int \vec{F}\,dt = \vec{F}_{\text{avg}}\Delta t"},
            {"label": "Inelastic & Recoil", "tex": r"m_1\vec{v}_{1i} + m_2\vec{v}_{2i} = (m_1 + m_2)\vec{v}_f"},
            {"label": "Elastic 1D Collision", "tex": r"v_{1i} - v_{2i} = -(v_{1f} - v_{2f}),\qquad m_1 v_{1i} + m_2 v_{2i} = m_1 v_{1f} + m_2 v_{2f}"},
        ],
    },
    {
        "id": "ch10",
        "code": "Ch. 10",
        "scope": "final",
        "sections": "10.1–10.8",
        "hours": 6,
        "titleAr": "الحركة الدورانية والعزوم",
        "titleEn": "Rotation of a Rigid Object",
        "formulas": [
            {"label": "Rotational Kinematics", "tex": r"\omega = \omega_0 + \alpha t,\qquad \Delta\theta = \omega_0 t + \frac{1}{2}\alpha t^2,\qquad v = r\omega,\quad a_t = r\alpha"},
            {"label": "Inertia & Rot. KE", "tex": r"I = \sum m_i r_i^2,\quad I_{\text{disk}} = \frac{1}{2}M R^2,\quad I_{\text{rod,end}} = \frac{1}{3}M L^2,\quad K_R = \frac{1}{2}I\omega^2"},
            {"label": "Torque & Balance", "tex": r"\tau = r F \sin\phi,\qquad \sum \tau = 0"},
            {"label": "Rotational Dynamics", "tex": r"\sum \tau = I \alpha,\qquad W = \tau \Delta\theta = \Delta K_R,\qquad P = \tau \omega"},
        ],
    },
]

SKILLS_CATALOG = [
    # Ch. 1 (2 skills)
    {
        "id": "S1.1",
        "chapterId": "ch1",
        "section": "1.1, 1.4",
        "scope": "mid1",
        "titleAr": "التحليل البعدي والوحدات الأساسية",
        "titleEn": "Dimensional Analysis & SI Units",
        "formulas": [
            r"[v] = L T^{-1},\quad [a] = L T^{-2},\quad [F] = M L T^{-2},\quad [E] = M L^2 T^{-2}",
        ],
    },
    {
        "id": "S1.2",
        "chapterId": "ch1",
        "section": "1.5",
        "scope": "mid1",
        "titleAr": "تحويل الوحدات",
        "titleEn": "Unit Conversions",
        "formulas": [
            r"1\ \text{km/h} = \frac{1000}{3600}\ \text{m/s},\qquad 1\ \text{mi} = 1609\ \text{m},\qquad 1\ \text{m} = 3.281\ \text{ft}",
        ],
    },
    # Ch. 2 (4 skills)
    {
        "id": "S2.1",
        "chapterId": "ch2",
        "section": "2.1–2.2",
        "scope": "mid1",
        "titleAr": "الإزاحة والسرعة المتوسطة والمتجهة",
        "titleEn": "Displacement, Average Velocity & Speed",
        "formulas": [
            r"\bar{v}_x = \frac{x_f - x_i}{\Delta t},\qquad \bar{v}_{\text{speed}} = \frac{d_{\text{total}}}{\Delta t}",
        ],
    },
    {
        "id": "S2.2",
        "chapterId": "ch2",
        "section": "2.2–2.3",
        "scope": "mid1",
        "titleAr": "المشتقات اللحظية والرسوم البيانية للحركة",
        "titleEn": "Derivatives x(t)/v(t) & Motion Graphs",
        "formulas": [
            r"v_x(t) = \frac{dx}{dt},\qquad a_x(t) = \frac{dv_x}{dt},\qquad \bar{a}_x = \frac{\Delta v_x}{\Delta t}",
        ],
    },
    {
        "id": "S2.3",
        "chapterId": "ch2",
        "section": "2.5",
        "scope": "mid1",
        "titleAr": "الحركة بتسارع ثابت في بُعد واحد",
        "titleEn": "1D Constant Acceleration Kinematics",
        "formulas": [
            r"v = v_0 + a t,\qquad x - x_0 = v_0 t + \frac{1}{2}a t^2,\qquad v^2 = v_0^2 + 2a(x - x_0)",
        ],
    },
    {
        "id": "S2.4",
        "chapterId": "ch2",
        "section": "2.6",
        "scope": "mid1",
        "titleAr": "السقوط الحر",
        "titleEn": "Freely Falling Objects",
        "formulas": [
            r"y - y_0 = v_{0y} t - \frac{1}{2}g t^2,\qquad v_y = v_{0y} - g t,\qquad g = 9.8\ \text{m/s}^2",
        ],
    },
    # Ch. 3 (3 skills)
    {
        "id": "S3.1",
        "chapterId": "ch3",
        "section": "3.1",
        "scope": "mid1",
        "titleAr": "الإحداثيات الديكارتية والقطبية والمسافة",
        "titleEn": "Cartesian & Polar Coordinates",
        "formulas": [
            r"x = r\cos\theta,\quad y = r\sin\theta,\qquad r = \sqrt{x^2 + y^2},\quad \theta = \tan^{-1}\!\left(\frac{y}{x}\right)",
        ],
    },
    {
        "id": "S3.2",
        "chapterId": "ch3",
        "section": "3.2–3.3",
        "scope": "mid1",
        "titleAr": "خصائص المتجهات والجمع الهندسي",
        "titleEn": "Vector Properties & Graphical Addition",
        "formulas": [
            r"|\vec{A} + \vec{B}| = \sqrt{A^2 + B^2 + 2AB\cos\theta},\qquad |A - B| \le |\vec{A}+\vec{B}| \le A + B",
        ],
    },
    {
        "id": "S3.3",
        "chapterId": "ch3",
        "section": "3.4",
        "scope": "mid1",
        "titleAr": "المركبات ومتجهات الوحدة والمحصلة",
        "titleEn": "Vector Components, Unit Vectors & Resultant",
        "formulas": [
            r"\vec{R} = \sum \vec{A}_i,\qquad R_x = \sum A_i\cos\theta_i,\quad R_y = \sum A_i\sin\theta_i",
        ],
    },
    # Ch. 4 (4 skills)
    {
        "id": "S4.1",
        "chapterId": "ch4",
        "section": "4.1–4.2",
        "scope": "mid1",
        "titleAr": "الحركة في بُعدين بتسارع ثابت",
        "titleEn": "2D Motion with Constant Acceleration",
        "formulas": [
            r"\vec{v}(t) = \vec{v}_0 + \vec{a}t,\qquad \vec{r}(t) = \vec{r}_0 + \vec{v}_0 t + \frac{1}{2}\vec{a}t^2",
        ],
    },
    {
        "id": "S4.2",
        "chapterId": "ch4",
        "section": "4.3",
        "scope": "mid1",
        "titleAr": "حركة المقذوفات",
        "titleEn": "Projectile Motion",
        "formulas": [
            r"x = (v_0\cos\theta_0)t,\qquad y = (v_0\sin\theta_0)t - \frac{1}{2}g t^2,\qquad R = \frac{v_0^2\sin(2\theta_0)}{g}",
        ],
    },
    {
        "id": "S4.3",
        "chapterId": "ch4",
        "section": "4.4",
        "scope": "mid1",
        "titleAr": "الحركة الدائرية المنتظمة",
        "titleEn": "Uniform Circular Motion Kinematics",
        "formulas": [
            r"a_c = \frac{v^2}{r} = \frac{4\pi^2 r}{T^2},\qquad v = \frac{2\pi r}{T} = 2\pi r f",
        ],
    },
    {
        "id": "S4.4",
        "chapterId": "ch4",
        "section": "4.5",
        "scope": "mid1",
        "titleAr": "التسارع المماسي والقطري",
        "titleEn": "Tangential & Radial Acceleration",
        "formulas": [
            r"\vec{a} = \vec{a}_r + \vec{a}_t,\qquad a_r = \frac{v^2}{r},\qquad a_t = \frac{dv}{dt},\qquad a = \sqrt{a_r^2 + a_t^2}",
        ],
    },
    # Ch. 5 (5 skills)
    {
        "id": "S5.1",
        "chapterId": "ch5",
        "section": "5.1–5.4",
        "scope": "mid2",
        "titleAr": "قوانين نيوتن والقصور ومحصلة القوى",
        "titleEn": "Newton's Laws, Inertia & Net Force",
        "formulas": [
            r"\sum \vec{F} = m\vec{a},\qquad \vec{F}_{12} = -\vec{F}_{21}",
        ],
    },
    {
        "id": "S5.2",
        "chapterId": "ch5",
        "section": "5.5–5.7",
        "scope": "mid2",
        "titleAr": "المصاعد والقوة العمودية والوزن الظاهري",
        "titleEn": "Elevators, Normal Force & Apparent Weight",
        "formulas": [
            r"n - m g = m a_y,\qquad T - m g = m a_y,\qquad n = m g \pm F\sin\theta",
        ],
    },
    {
        "id": "S5.3",
        "chapterId": "ch5",
        "section": "5.7",
        "scope": "mid2",
        "titleAr": "الاتزان السكوني والشد في الحبال",
        "titleEn": "Static Equilibrium & Hanging Tensions",
        "formulas": [
            r"\sum F_x = 0,\qquad \sum F_y = 0,\qquad T_1\cos\alpha = T_2\cos\beta,\quad T_1\sin\alpha + T_2\sin\beta = m g",
        ],
    },
    {
        "id": "S5.4",
        "chapterId": "ch5",
        "section": "5.7",
        "scope": "mid2",
        "titleAr": "البكرات والأجسام المترابطة والسطوح الملساء",
        "titleEn": "Frictionless Inclines, Pulleys & Connected Blocks",
        "formulas": [
            r"a = \frac{F_{\text{net}}}{m_1 + m_2},\qquad a_{\text{incline}} = g\sin\theta",
        ],
    },
    {
        "id": "S5.5",
        "chapterId": "ch5",
        "section": "5.8",
        "scope": "mid2",
        "titleAr": "الاحتكاك السكوني والحركي",
        "titleEn": "Static & Kinetic Friction",
        "formulas": [
            r"f_{s,\max} = \mu_s n,\qquad f_k = \mu_k n,\qquad \sum F = m a",
        ],
    },
    # Ch. 6 (2 skills)
    {
        "id": "S6.1",
        "chapterId": "ch6",
        "section": "6.1",
        "scope": "mid2",
        "titleAr": "المنعطفات الأفقية والمائلة والبندول المخروطي",
        "titleEn": "Horizontal/Banked Curves & Conical Pendulum",
        "formulas": [
            r"v_{\max} = \sqrt{\mu_s g r},\qquad \tan\theta = \frac{v^2}{r g},\qquad F_c = \frac{m v^2}{r}",
        ],
    },
    {
        "id": "S6.2",
        "chapterId": "ch6",
        "section": "6.1",
        "scope": "mid2",
        "titleAr": "الحركة الدائرية الرأسية",
        "titleEn": "Vertical Circular Motion",
        "formulas": [
            r"T_{\text{bot}} - m g = \frac{m v^2}{r},\qquad T_{\text{top}} + m g = \frac{m v^2}{r}",
        ],
    },
    # Ch. 7 (4 skills)
    {
        "id": "S7.1",
        "chapterId": "ch7",
        "section": "7.2–7.3",
        "scope": "mid2",
        "titleAr": "شغل القوة الثابتة والضرب القياسي",
        "titleEn": "Constant-Force Work & Scalar Product",
        "formulas": [
            r"W = \vec{F}\cdot\vec{d} = F d \cos\theta,\qquad \vec{A}\cdot\vec{B} = A_x B_x + A_y B_y + A_z B_z = A B \cos\theta",
        ],
    },
    {
        "id": "S7.2",
        "chapterId": "ch7",
        "section": "7.4",
        "scope": "mid2",
        "titleAr": "شغل القوة المتغيرة والنابض",
        "titleEn": "Varying-Force Work, Graphs & Springs",
        "formulas": [
            r"W = \int_{x_i}^{x_f} F_x\,dx,\qquad W_s = \frac{1}{2}k x_i^2 - \frac{1}{2}k x_f^2",
        ],
    },
    {
        "id": "S7.3",
        "chapterId": "ch7",
        "section": "7.5–7.7",
        "scope": "mid2",
        "titleAr": "الطاقة الحركية ونظرية الشغل والطاقة",
        "titleEn": "Kinetic Energy & Work-Energy Theorem",
        "formulas": [
            r"W_{\text{net}} = \Delta K = \frac{1}{2}m v_f^2 - \frac{1}{2}m v_i^2,\qquad \Delta K - W_{\text{app}} = -f_k d",
        ],
    },
    {
        "id": "S7.4",
        "chapterId": "ch7",
        "section": "7.8",
        "scope": "mid2",
        "titleAr": "القدرة الميكانيكية",
        "titleEn": "Mechanical Power",
        "formulas": [
            r"P_{\text{avg}} = \frac{W}{\Delta t},\qquad P = \vec{F}\cdot\vec{v},\qquad 1\ \text{hp} = 746\ \text{W}",
        ],
    },
    # Ch. 8 (3 skills)
    {
        "id": "S8.1",
        "chapterId": "ch8",
        "section": "8.1–8.2",
        "scope": "mid2",
        "titleAr": "حفظ الطاقة الميكانيكية والأنظمة المعزولة",
        "titleEn": "Conservation of Mechanical Energy",
        "formulas": [
            r"K_i + U_{gi} + U_{si} = K_f + U_{gf} + U_{sf}",
        ],
    },
    {
        "id": "S8.2",
        "chapterId": "ch8",
        "section": "8.3–8.4",
        "scope": "mid2",
        "titleAr": "القوى غير المحافظة وفقد الطاقة بالاحتكاك",
        "titleEn": "Nonconservative Forces & Friction Energy Loss",
        "formulas": [
            r"\Delta E_{\text{mech}} = (K_f + U_f) - (K_i + U_i) = -f_k d = W_{\text{nc}}",
        ],
    },
    {
        "id": "S8.3",
        "chapterId": "ch8",
        "section": "8.5",
        "scope": "mid2",
        "titleAr": "دالة طاقة الوضع واستنتاج القوة المحافظة",
        "titleEn": "Potential Energy Function U(x) & Force",
        "formulas": [
            r"F_x = -\frac{dU(x)}{dx},\qquad \Delta U = -\int_{x_i}^{x_f} F_x\,dx",
        ],
    },
    # Ch. 9 (4 skills)
    {
        "id": "S9.1",
        "chapterId": "ch9",
        "section": "9.1–9.2",
        "scope": "final",
        "titleAr": "كمية الحركة والدفع ومنحنيات القوة والزمن",
        "titleEn": "Linear Momentum, Impulse & F-t Graphs",
        "formulas": [
            r"\vec{p} = m\vec{v},\qquad \vec{I} = \Delta\vec{p} = \vec{F}_{\text{avg}}\Delta t,\qquad K = \frac{p^2}{2m}",
        ],
    },
    {
        "id": "S9.2",
        "chapterId": "ch9",
        "section": "9.3",
        "scope": "final",
        "titleAr": "التصادم غير المرن والالتحام والارتداد",
        "titleEn": "1D Inelastic Collisions & Recoil",
        "formulas": [
            r"m_1 v_{1i} + m_2 v_{2i} = (m_1 + m_2) v_f,\qquad m_1\vec{v}_{1f} + m_2\vec{v}_{2f} = 0",
        ],
    },
    {
        "id": "S9.3",
        "chapterId": "ch9",
        "section": "9.3",
        "scope": "final",
        "titleAr": "التصادم المرن في بُعد واحد",
        "titleEn": "1D Elastic Collisions",
        "formulas": [
            r"m_1 v_{1i} + m_2 v_{2i} = m_1 v_{1f} + m_2 v_{2f},\qquad v_{1i} - v_{2i} = -(v_{1f} - v_{2f})",
        ],
    },
    {
        "id": "S9.4",
        "chapterId": "ch9",
        "section": "9.4",
        "scope": "final",
        "titleAr": "التصادمات والانفجارات في بُعدين",
        "titleEn": "2D Collisions & Explosions",
        "formulas": [
            r"\sum p_{xi} = \sum p_{xf},\qquad \sum p_{yi} = \sum p_{yf}",
        ],
    },
    # Ch. 10 (4 skills)
    {
        "id": "S10.1",
        "chapterId": "ch10",
        "section": "10.1–10.3",
        "scope": "final",
        "titleAr": "الحركة الدورانية والكميات الخطية والزاوية",
        "titleEn": "Rotational Kinematics & Linear-Angular Relations",
        "formulas": [
            r"\omega = \omega_0 + \alpha t,\qquad \Delta\theta = \omega_0 t + \frac{1}{2}\alpha t^2,\qquad v = r\omega,\quad a_t = r\alpha",
        ],
    },
    {
        "id": "S10.2",
        "chapterId": "ch10",
        "section": "10.4–10.5",
        "scope": "final",
        "titleAr": "عزم القصور الذاتي والطاقة الحركية الدورانية",
        "titleEn": "Moment of Inertia & Rotational Kinetic Energy",
        "formulas": [
            r"I = \sum m_i r_i^2,\qquad K_R = \frac{1}{2}I\omega^2,\qquad I_{\text{disk}} = \frac{1}{2}MR^2,\quad I_{\text{rod,end}} = \frac{1}{3}ML^2",
        ],
    },
    {
        "id": "S10.3",
        "chapterId": "ch10",
        "section": "10.6",
        "scope": "final",
        "titleAr": "العزم واتزان العزوم",
        "titleEn": "Torque & Rotational Equilibrium",
        "formulas": [
            r"\tau = r F \sin\phi = |\vec{r}\times\vec{F}|,\qquad \sum \tau = 0",
        ],
    },
    {
        "id": "S10.4",
        "chapterId": "ch10",
        "section": "10.7–10.8",
        "scope": "final",
        "titleAr": "ديناميكا الدوران والشغل والقدرة الدورانية",
        "titleEn": "Rotational Dynamics, Work & Energy",
        "formulas": [
            r"\sum \tau = I\alpha,\qquad W = \tau\Delta\theta = \frac{1}{2}I(\omega_f^2 - \omega_i^2),\qquad P = \tau\omega",
        ],
    },
]

SKILL_MAP = {s["id"]: s for s in SKILLS_CATALOG}
CHAPTER_MAP = {c["id"]: c for c in OFFICIAL_CHAPTERS}
