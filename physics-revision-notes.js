// Physics Revision Notes — ICSE Class 8
// Source: /Users/dr.ajayshukla/Physics_class8/ (1.pdf – 6.pdf)
// Chapters covered: ch5-light (12 notes), ch6-heat (8 notes) — Total: 20 notes

const PHYSICS_REVISION_NOTES = [
  // ============================================================
  // CHAPTER 5: LIGHT ENERGY (1.pdf – 4.pdf)
  // ============================================================
  {
    id: "phy-rev-ch5-01",
    topicId: "ch5-light",
    type: "note",
    subtopic: "1. Refraction of Light & Rules of Bending",
    source: "revision",
    content: `**Executive summary:** **Refraction of light** is the bending of a light ray when it travels obliquely (at an angle) from one transparent medium to another. It happens because light travels at different speeds in different optical media.

**Must know**
• **Optical density ≠ mass density** — optical density measures how much a medium slows down light (e.g., turpentine is less dense in mass than water, yet optically denser).
• **Oblique entry is required for bending** — when light enters a new medium at an angle, one side of the wavefront slows down (or speeds up) before the other side, turning the ray.
• **Normal incidence (∠i = 0°)** — if light hits the boundary straight at 90° (along the normal), its **speed changes**, but it **does not bend** (∠i = ∠r = 0°).
• **Rarer → Denser:** Light slows down and bends **towards the normal** (∠i > ∠r).
• **Denser → Rarer:** Light speeds up and bends **away from the normal** (∠i < ∠r).`,
    explanation: `**📊 Chart — Rules of Bending for Light**
| Path of Light | Speed Change | Direction of Bending | Angle Relation |
| --- | --- | --- | --- |
| Rarer → Denser (e.g., Air → Glass) | Slows down | Bends **towards** the normal | ∠i > ∠r |
| Denser → Rarer (e.g., Glass → Air) | Speeds up | Bends **away from** the normal | ∠i < ∠r |
| Along the Normal (90° to surface) | Changes speed | **No bending** (goes straight) | ∠i = ∠r = 0° |

**Definitions / Exam traps:**
• **Refraction** — change in direction of a light ray when passing obliquely from one transparent medium into another.
• **Trap:** "Does light bend when it hits glass at 90° to the surface?" → **NO.** Angle of incidence ∠i is measured from the **normal**, so hitting perpendicular to the surface means ∠i = 0°, hence ∠r = 0° (speed still changes!).
• **Trap:** Do not confuse **mass density** (kg/m³) with **optical density** (refractive index).

**Cornell cues (self-test):**
• Define refraction of light and state the exact condition under which light does NOT bend at a boundary.
• Why does a light ray bend towards the normal when entering glass from air?
• Compare ∠i and ∠r for (a) Air → Water and (b) Glass → Air.`,
    teacherTip: "Imagine a toy car rolling from smooth pavement (rarer) onto thick mud (denser) at an angle: the first wheel in the mud slows down first, swinging the whole car towards the normal!",
    examTip: "Always state BOTH speed change and direction relative to the normal in 2-mark 'Why does light bend?' questions."
  },
  {
    id: "phy-rev-ch5-02",
    topicId: "ch5-light",
    type: "note",
    subtopic: "2. Laws of Refraction (SNAIL) & Glass Slab (FIRE)",
    source: "revision",
    content: `**Executive summary:** Refraction obeys two universal laws (**समतल – SNAIL**). When light passes through a **rectangular glass slab** with parallel opposite faces and the same medium on both sides (Air → Glass → Air), the emergent ray comes out parallel to the incident ray (**∠i = ∠e**), shifted sideways (**lateral displacement**).

**Must know**
• **First Law (समतल — Same Plane):** The incident ray, the refracted ray, and the normal at the point of incidence all lie in the **same plane**.
• **Second Law (SNAIL — Snell's Law):** For a given pair of media and a given colour of light, the ratio of the sine of the angle of incidence to the sine of the angle of refraction is constant: **sin i / sin r = constant (n)**, or generally **n₁ sin i = n₂ sin r**.
• **Glass Slab — Memory Trick FIRE:** **F**irst face (ray strikes) → **I**ncidence angle (∠i) → **R**efraction angle (∠r inside slab) → **E**mergence angle (∠e exiting slab).
• **Why ∠i = ∠e in a glass slab:** The bending towards the normal on entering equals the exact bending away from the normal on exiting because the two faces are parallel and the outer medium is the same on both sides.`,
    explanation: `**📊 Chart — Tracking a Ray Through a Rectangular Glass Slab (F-I-R-E)**
| Step | Ray / Angle | Location & Meaning |
| --- | --- | --- |
| **F** | First face | Incident ray strikes the top air–glass boundary obliquely |
| **I** | Angle of Incidence (∠i) | Angle between incident ray and normal at first face |
| **R** | Angle of Refraction (∠r) | Angle between refracted ray and normal inside glass (∠r < ∠i) |
| **E** | Angle of Emergence (∠e) | Angle between emergent ray and normal at second face (∠e = ∠i) |

**Definitions / Exam traps:**
• **Lateral Displacement** — the perpendicular sideways shift between the original incident ray path and the parallel emergent ray.
• **Snell's Law condition:** Only holds for a **given pair of media** and a **given colour (wavelength)** of light.
• **Exam trap:** In a rectangular glass slab, there is **no net angular deviation** (emergent ray is parallel to incident ray), only sideways **lateral displacement**.

**Cornell cues (self-test):**
• State both Laws of Refraction using the memory trick समतल – SNAIL.
• Under what two conditions does ∠i = ∠e hold for a glass slab?
• Define lateral displacement.`,
    teacherTip: "Remember: 'Snell's Law is SINCERE' → sin i / sin r = constant! And F-I-R-E traces the ray from entry to exit.",
    examTip: "In ray diagrams of a glass slab, always draw the original incident ray extended as a **dotted line** to show lateral displacement clearly."
  },
  {
    id: "phy-rev-ch5-03",
    topicId: "ch5-light",
    type: "note",
    subtopic: "3. Refractive Index, Wave Speed & Why Rays Shift",
    source: "revision",
    content: `**Executive summary:** The **refractive index (n)** measures how much a medium slows down light and bends it. Because it is a ratio of two speeds, **n has NO unit**. Light obeys the wave equation **v = f × λ**: during refraction, **frequency (f) NEVER changes**, while **velocity (v) and wavelength (λ) decrease** in a denser medium.

**Must know**
• **Absolute Refractive Index (n):** Ratio of speed of light in vacuum (**c = 3 × 10⁸ m/s**) to speed of light in the medium (**v**): **n = c / v**.
• **Relative Refractive Index (n₂₁):** Ratio of speed of light in Medium 1 to Medium 2: **n₂₁ = v₁ / v₂ = n₂ / n₁**.
• **Why n has NO unit:** Speed divided by speed ((m/s) / (m/s)) cancels out completely, leaving a pure number ≥ 1 for vacuum/media.
• **Wave Equation (v = f × λ):** Frequency **f** depends only on the light source and **never changes** on refraction. In a denser medium (higher n), **v decreases** and **λ decreases** together.
• **What causes MORE bending:** (1) **Higher refractive index (n)** → sharper bend (Diamond bends light far more than water); (2) **Shorter wavelength (λ)** → slows down more in glass/water → bends more (**Violet bends most**, **Red bends least**).`,
    explanation: `**📊 Chart — Speed of Light & Refractive Index in Common Media**
| Medium | Speed of Light (v) | Refractive Index (n) | Optical Density |
| --- | --- | --- | --- |
| Vacuum | 3.00 × 10⁸ m/s | 1.00 | Least dense (reference) |
| Air | ≈ 3.00 × 10⁸ m/s | 1.0003 | Very rare |
| Water | 2.25 × 10⁸ m/s | 1.33 | Moderately dense |
| Glass (Crown) | 2.00 × 10⁸ m/s | 1.50 | Dense |
| Diamond | 1.24 × 10⁸ m/s | 2.42 | Densest (bends light most) |

**Definitions / Exam traps:**
• **Exam trap:** "What happens to the frequency of light when it enters water from air?" → **It remains unchanged.** Only speed and wavelength decrease.
• **Numerical tip:** Since n = c / v, a higher n always means a **slower** speed of light in that medium.

**Cornell cues (self-test):**
• Why does refractive index have no SI unit?
• Which wave quantity stays constant during refraction, and which two change?
• Given n_glass = 1.5 and c = 3 × 10⁸ m/s, calculate the speed of light in glass.`,
    teacherTip: "Frequency is the 'fingerprint' of the light source — crossing from air to glass can slow light down (v) and squeeze its steps (λ), but it never changes its beat (f)!",
    examTip: "Memorise the 4 key refractive indices: Air ≈ 1.00, Water = 1.33, Glass = 1.50, Diamond = 2.42."
  },
  {
    id: "phy-rev-ch5-04",
    topicId: "ch5-light",
    type: "note",
    subtopic: "4. Total Internal Reflection (TIR) & Its Uses",
    source: "revision",
    content: `**Executive summary:** **Total Internal Reflection (TIR)** is the complete (100%, zero-loss) bouncing back of a light ray into the same denser medium when it strikes the boundary of a rarer medium at an angle greater than the **critical angle (i_c)**.

**Must know**
• **Critical Angle (i_c):** The specific angle of incidence in the denser medium for which the angle of refraction in the rarer medium is **exactly 90°** (refracted ray grazes the boundary).
• **Higher n = Smaller i_c:** Water → Air: **i_c ≈ 48.6°** | Glass → Air: **i_c ≈ 42°** | Diamond → Air: **i_c ≈ 24.4°** (tiny critical angle traps light inside, making diamonds sparkle!).
• **Two Essential Conditions for TIR (BOTH must hold):**
  1. Light must travel from an **optically denser medium to an optically rarer medium** (e.g., glass → air, NEVER air → glass).
  2. Angle of incidence in the denser medium must be **greater than the critical angle** (**∠i > i_c**).
• **Why called "Total"?** Ordinary silvered mirrors absorb some light (~5–10%); TIR reflects **100% of light** with zero energy loss.`,
    explanation: `**📊 Chart — 3 Stages When Light Goes from Denser to Rarer Medium**
| Stage | Angle Condition | What Happens to the Light Ray? |
| --- | --- | --- |
| 1. Normal Refraction | ∠i < i_c | Ray exits into the rarer medium, bending away from the normal |
| 2. Critical State | ∠i = i_c | Refracted ray travels right along the boundary (**∠r = 90°**) |
| 3. Total Internal Reflection | ∠i > i_c | Ray cannot escape; reflects 100% back into the denser medium (**∠i = ∠r_reflected**) |

**Real-Life Uses & Natural Example of TIR:**
• **Optical Fibres (Internet & Medical Endoscopy):** Hair-thin glass/plastic tube with a **higher-n inner core** wrapped in a **lower-n outer cladding**. Light hits the core–cladding boundary at ∠i > i_c and bounces repeatedly along bends with almost zero signal loss. Used in high-speed telecom and medical endoscopy.
• **Reflecting Prisms (45°–90°–45°):** Used in binoculars, periscopes, and cameras. Light hits the slanted face at **45° (> 42° critical angle of glass)** and turns cleanly by **90° or 180°** — brighter and sharper than mirrors, and never tarnishes.
• **Road & Bicycle Reflectors ("Cat's Eyes"):** Tiny prism-shaped plastic facets bounce car headlights straight back towards the driver's eyes without electricity.
• **Mirage (Natural TIR):** Hot air near desert sand/asphalt is optically rarer; cooler air above is denser. Light from the sky curves upward via TIR into your eyes; your brain traces it down to the road, creating an illusion of water.

**Definitions / Exam traps:**
• **Exam trap:** Can TIR occur when light goes from air into glass? → **NEVER.** Light must travel from **denser → rarer**.

**Cornell cues (self-test):**
• Define Critical Angle and Total Internal Reflection.
• State the two essential conditions for TIR.
• Why are 45°–90°–45° prisms preferred over ordinary mirrors in periscopes and binoculars?`,
    teacherTip: "Remember the 2-part password for TIR: 'D → R' (Denser to Rarer) AND 'i > i_c'. If either one fails, TIR cannot happen!",
    examTip: "In optical fibre questions, always mention **high-n core** + **low-n cladding** so light strikes at **∠i > i_c**."
  },
  {
    id: "phy-rev-ch5-05",
    topicId: "ch5-light",
    type: "note",
    subtopic: "5. Everyday Optical Phenomena (Why & How)",
    source: "revision",
    content: `**Executive summary:** Everyday optical effects — bent pencils, rainbows, blue skies, red sunsets, blue seas, and road mirages — all come from **refraction**, **dispersion**, **scattering**, and **total internal reflection**. We see non-luminous objects only because they reflect light into our eyes; an object's colour is the colour it reflects.

**Must know**
• **Bent Pencil in Water (Refraction):** Rays from the submerged tip travel from water (denser) → air (rarer) and bend away from the normal. Our brain traces them straight back, making the tip look **higher (apparent depth)** than its real position.
• **Prism Dispersion:** White sunlight is 7 colours (VIBGYOR). Each wavelength travels at a different speed in glass (Violet slowest → bends most; Red fastest → bends least). Tilted prism faces fan them out.
• **Rainbow:** Raindrops act like tiny prisms: sunlight undergoes **(1) Refraction + Dispersion** entering the drop → **(2) Internal Reflection** off the back → **(3) Second Refraction** exiting to your eye.
• **Blue Sky (Rayleigh Scattering):** Gas molecules scatter shorter wavelengths far more strongly than longer ones. Blue light (short λ) scatters across the whole sky into our eyes.
• **Red/Yellow Sunrise & Sunset:** Sun is near the horizon, so light travels through a much **thicker layer of atmosphere**. Blue light scatters away before reaching us; only longest wavelengths (**red/orange**) survive.
• **Blue Sea:** (1) Deep water selectively absorbs longer wavelengths (red, orange, yellow), leaving blue to scatter back; (2) Surface also reflects the blue sky.
• **Mirage on Hot Road:** Hot air right above asphalt is optically rarer than cooler air above. Sky light travels downward (denser → rarer), bends away at each layer until **TIR** curves it up into your eyes — brain traces it straight down as a puddle.`,
    explanation: `**📊 Chart — Everyday Optical Phenomena at a Glance**
| Phenomenon | Core Physics Principle | Key "Why" Mechanism |
| --- | --- | --- |
| Pencil looks bent in water | Refraction (Denser → Rarer) | Rays bend away from normal; brain sees raised apparent depth |
| Rainbow after rain | Refraction + Dispersion + Internal Reflection | Water droplets split sunlight and reflect colours back |
| Blue sky | Rayleigh Scattering (∝ 1/λ⁴) | Short-wavelength blue light scatters strongly in all directions |
| Red sunset / sunrise | Atmospheric Scattering | Thick air layer scatters away blue; long-λ red/orange reach eyes |
| Blue sea | Selective Absorption + Reflection | Deep water absorbs red/yellow; surface reflects blue sky |
| Mirage on hot road | Refraction + Total Internal Reflection | Cool (denser) → hot (rarer) air layers curve sky light upward |

**Cornell cues (self-test):**
• Explain "How" and "Why" a pencil dipped obliquely in water appears bent.
• Why does the sun appear reddish at sunrise and sunset, but white at noon?
• List the three optical steps inside a raindrop that produce a rainbow.`,
    teacherTip: "For every 'Give Reason' light question, use the 2-step template: **How** (which medium/wave does what) → **Why** (refraction / scattering / TIR rule).",
    examTip: "Don't just write 'due to refraction' for a bent pencil — specify **water (denser) to air (rarer)**, **bends away from normal**, and **apparent depth**."
  },
  {
    id: "phy-rev-ch5-06",
    topicId: "ch5-light",
    type: "note",
    subtopic: "6. Dispersion, Spectrum & Electromagnetic Waves",
    source: "revision",
    content: `**Executive summary:** **Dispersion** is the splitting of white (polychromatic) light into its seven constituent colours (**V-I-B-G-Y-O-R**) when passing through a refracting medium like a glass prism (proved by **Sir Isaac Newton, 1666**). Visible light (400–700 nm) is only a tiny strip of the full **Electromagnetic (EM) Spectrum**, all travelling at **3 × 10⁸ m/s** in vacuum.

**Must know**
• **Spectrum:** The continuous band of 7 colours (bottom to top: **V-I-B-G-Y-O-R**) with no sharp boundaries between shades.
• **Visible Wavelength Range:** **400 nm (Violet)** to **700 nm (Red)**.
• **Why a Prism Separates White Light:** In vacuum/air all 7 colours travel at **3 × 10⁸ m/s**. In glass, different wavelengths slow down differently, giving glass a different refractive index (**μ = c/v**) for each colour. Because a prism's two refracting faces are **inclined (typically 60°)** rather than parallel, the second face amplifies the split.
• **4-Step Chain — Why Red Deviates Least & Violet Most:**
  1. **Wavelength:** Red longest (700 nm); Violet shortest (400 nm).
  2. **Speed in glass:** Red travels **fastest**; Violet travels **slowest**.
  3. **Refractive index (μ = c/v):** Lowest μ for Red; highest μ for Violet.
  4. **Deviation:** Red bends **least** (top); Violet bends **most** (bottom).
• **Memory Trick for EM Waves (Longest → Shortest λ):** **R**ich **M**en **I**n **V**egas **U**se **X**pensive **G**adgets (**R**adio → **M**icro → **I**nfrared → **V**isible → **U**V → **X**-ray → **G**amma).`,
    explanation: `**📊 Chart — Classification of Electromagnetic (EM) Waves (Shortest to Longest λ)**
| EM Wave | Relative Wavelength & Frequency | Common Sources & Uses |
| --- | --- | --- |
| **Gamma Rays** | Shortest λ, highest frequency & energy | Nuclear reactions; sterilising medical tools, cancer radiotherapy |
| **X-Rays** | Very short λ | X-ray tubes; medical bone imaging, airport baggage scanners |
| **Ultraviolet (UV)** | Shorter than violet light | Sun, UV lamps; water purification, detecting fake currency |
| **Visible Light** | **400 nm to 700 nm** | Sun, bulbs; human vision, photosynthesis |
| **Infrared (IR)** | Longer than red light | Warm bodies, Sun; TV remotes, thermal cameras, night vision |
| **Microwaves** | Millimetres to centimetres | Radar, satellites, microwave ovens, Wi-Fi |
| **Radio Waves** | Longest λ, lowest frequency | Radio/TV broadcasting, mobile networks |

**Other Dispersing Objects vs Non-Prism Colour Effects:**
• **Raindrops** (natural rainbows), **Cut Diamonds** (high n = 2.42 + angled facets = "fire"), and **beveled glass / mirror-in-water** all split light by prism-like dispersion.
• **Important Distinction (Exam Trap!):** Soap bubbles, oil slicks on wet roads, and CD/DVD surfaces show rainbow colours by **interference and diffraction** of light waves — **NOT** prism dispersion!

**Cornell cues (self-test):**
• List the 7 EM waves in order of decreasing wavelength using the memory trick.
• Trace the 4-step cause-and-effect chain explaining why Violet deviates more than Red in a glass prism.
• Do soap bubbles and CDs produce colours by prism dispersion? Explain.`,
    teacherTip: "Longer wavelength = bigger strides = less slowed down by glass = bends less! So **Red (700 nm)** breezes through fastest and stays at the top.",
    examTip: "All EM waves are **transverse waves**, need **no medium**, and travel at **3 × 10⁸ m/s** in vacuum."
  },
  {
    id: "phy-rev-ch5-07",
    topicId: "ch5-light",
    type: "note",
    subtopic: "7. Scattering, Deviation vs Dispersion & Newton's Disc",
    source: "revision",
    content: `**Executive summary:** **Deviation** bends any light ray (even single-colour monochromatic light), whereas **Dispersion** splits only white (polychromatic) light into 7 colours. White light can be recombined from a spectrum using an **inverted second prism**, a **convex lens**, or **Newton's Colour Disc** (via **persistence of vision ≈ 1/16 s**).

**Must know**
• **Why Traffic Danger Signals Are Red:** Scattering ∝ **1 / λ⁴**. Red has the longest visible wavelength, so fog, smoke, and rain scatter it the **least** — it travels farthest and stays clearly visible.
• **Yellow/Amber (Fog/Caution):** Low scattering in mist + high peripheral visibility without harsh glare. **Green ("Go"):** Peak daylight sensitivity of human eye + strong contrast with red. **Blue + Red (Police/Ambulance):** Red cuts through fog/daylight; blue stands out sharply at night (rod cells sensitive to blue-green).
• **Recombination with Two Prisms:** Place Prism 1 upright and Prism 2 **inverted** (upside down) beside it. Together they act like a parallel-sided glass slab — Prism 2 cancels Prism 1's spread, merging all 7 colours back into a **single white beam**.
• **Newton's Conclusions:** (1) White light is a mixture of 7 colours; (2) A prism **does not create** colours — it only separates colours already present.
• **Newton's Disc:** Cardboard disc with 7 equal VIBGYOR sectors. Spinning rapidly makes all 7 colours hit the retina within **1/16th of a second** (persistence of vision), overlapping in the brain to look **greyish-white** (not pure dazzling white because paint pigments absorb some light and aren't 100% pure).`,
    explanation: `**📊 Chart — Deviation vs. Dispersion**
| Feature | Deviation | Dispersion |
| --- | --- | --- |
| **Definition** | Bending of a light ray from its straight path through a prism | Splitting of white light into its 7 constituent colours |
| **Light Needed** | Both **monochromatic** (1-colour) & **polychromatic** (white) | **Only polychromatic** (white) light |
| **Main Cause** | Change in speed entering denser medium with inclined faces | Different speeds (and refractive indices) for different colours |
| **Outcome** | Ray changes direction (angle of deviation) | White beam spreads into a VIBGYOR band |
| **Example** | Red laser bending through a prism without splitting | Sunlight passing through a prism to form VIBGYOR |

**Three Ways to Recombine a Spectrum into White Light:**
• **1. Inverted Second Prism:** Optically cancels the angular spread of the first prism.
• **2. Convex (Converging) Lens:** Focuses all 7 dispersed rays onto a single point on a screen → bright white spot.
• **3. Newton's Colour Disc:** Blends all 7 colours visually on the retina via persistence of vision.

**Definitions / Exam traps:**
• **Exam trap:** A single-colour (monochromatic) ray passing through a prism undergoes **deviation only — never dispersion**. White light undergoes **both**.

**Cornell cues (self-test):**
• State 4 differences between Deviation and Dispersion.
• Why does a spun Newton's Disc look greyish-white rather than pure dazzling white?
• Why are danger signals and brake lights red?`,
    teacherTip: "Monochromatic = 1 colour = Deviation ONLY. Polychromatic (white) = 7 colours = Deviation + Dispersion!",
    examTip: "Always mention **persistence of vision (1/16th of a second)** when explaining Newton's Disc."
  },
  {
    id: "phy-rev-ch5-08",
    topicId: "ch5-light",
    type: "note",
    subtopic: "8. Spherical Mirrors & Mirror vs. Lens Comparisons",
    source: "revision",
    content: `**Executive summary:** A **mirror** is a smooth, highly polished opaque surface (glass coated with silver/aluminium + dark protective paint) that forms images by **regular reflection**. **Spherical mirrors** are curved parts of an imaginary hollow glass sphere: **Concave** curves inward (converging) and **Convex** curves outward (diverging).

**Must know**
• **Plane Mirror:** Completely flat reflecting surface (everyday dressing mirror).
• **Concave Mirror (Converging):** Reflecting surface curves **inward** (like a cave / inner side of a steel spoon); outer bulged side is painted. Brings parallel rays **together**.
• **Convex Mirror (Diverging):** Reflecting surface curves **outward** (like the back of a spoon); inner hollow side is painted. Spreads parallel rays **apart**.
• **Mirror vs. Lens Opposite Rule:** Mirrors work by **reflection** (opaque); Lenses work by **refraction** (transparent). For the same name (*convex* or *concave*), a mirror and a lens do **opposite jobs** on parallel rays!`,
    explanation: `**📊 Chart — Convex Mirror vs. Convex Lens**
| Feature | Convex Mirror | Convex Lens |
| --- | --- | --- |
| **Material** | Opaque (painted on one side) | Transparent (light passes through) |
| **Works by** | **Reflection** (bouncing of light) | **Refraction** (bending of light) |
| **Action on parallel rays** | **Diverging** (spreads rays apart) | **Converging** (brings rays together) |
| **Focus** | Virtual focus (behind mirror) | Real focus (on the other side) |
| **Image formed** | Always virtual, erect, diminished | Mostly real & inverted (virtual only when very close) |

**📊 Chart — Concave Mirror vs. Concave Lens**
| Feature | Concave Mirror | Concave Lens |
| --- | --- | --- |
| **Material** | Opaque (painted on one side) | Transparent (light passes through) |
| **Works by** | **Reflection** | **Refraction** |
| **Action on parallel rays** | **Converging** (brings rays together) | **Diverging** (spreads rays apart) |
| **Focus** | Real focus (in front of mirror) | Virtual focus (same side as object) |
| **Image formed** | Mostly real & inverted (virtual only when very close) | Always virtual, erect, diminished |

**Cornell cues (self-test):**
• How is a mirror constructed from a clean glass sheet?
• Why is a concave mirror called a converging mirror while a concave lens is diverging?
• Compare a convex mirror and a convex lens on 4 features.`,
    teacherTip: "Spoon trick: **Con-CAVE** = cave side (hollow inner side) that holds soup; **Con-VEX** = back bulging side!",
    examTip: "Never mix up Convex Mirror (diverging) with Convex Lens (converging) — always check whether the question says **mirror** or **lens**."
  },
  {
    id: "phy-rev-ch5-09",
    topicId: "ch5-light",
    type: "note",
    subtopic: "9. Mirror Terms (P, C, R, F, f), f = R/2 Proof & Real vs. Virtual",
    source: "revision",
    content: `**Executive summary:** Every spherical mirror is defined by six geometric points/distances (**P, C, R, Principal Axis, F, f**), linked by **f = R / 2** (for small-aperture mirrors). **Real images** in mirrors are always **FIR** (**F**ront, **I**nverted, **R**eal); **Virtual images** are always **BEV** (**B**ehind, **E**rect, **V**irtual).

**Must know**
• **Pole (P):** Exact geometric centre of the reflecting surface (lies **on** the mirror).
• **Centre of Curvature (C):** Centre of the imaginary hollow sphere (lies **outside** the mirror, on its hollow side).
• **Radius of Curvature (R):** Straight distance **PC** between Pole and Centre of Curvature.
• **Principal Axis:** Straight imaginary line passing through P and C (meets mirror at 90° at P).
• **Principal Focus (F):** Point on principal axis where parallel rays actually meet (concave) or appear to diverge from (convex) after reflection.
• **Focal Length (f):** Distance **PF** between Pole and Focus. **Formula:** **f = R / 2** (or **R = 2f**).
• **Why F & C are in front of a Concave Mirror:** C always lies on the hollow inner side of the sphere. In a concave mirror, the hollow side is the reflecting surface, so C (and halfway point F) face the front. In a convex mirror, the hollow side is painted behind, so C and F lie **behind** the mirror.`,
    explanation: `**Why & How: Proof of f = R / 2 (Small Aperture)**
• Consider a ray parallel to the principal axis hitting the mirror at M (close to P).
• Join C to M: any radius hits a sphere at 90°, so **CM is the normal**.
• By Law of Reflection: **∠i = ∠r**. By alternate interior angles (parallel ray): **∠i = ∠MCF**.
• Thus in ΔCMF, **∠MCF = ∠CMF** → isosceles triangle → **CF = FM**.
• For a small aperture, M is very close to P, so **FM ≈ FP**.
• Therefore **CF = FP** → F is the exact midpoint of PC → **PF = PC / 2**, i.e., **f = R / 2**.

**📊 Chart — Real Focus vs. Virtual Focus**
| Feature | Real Focus (Concave Mirror) | Virtual Focus (Convex Mirror) |
| --- | --- | --- |
| **Position** | In front of the mirror | Behind the mirror |
| **How it forms** | Reflected rays actually intersect at F | Reflected rays diverge; appear to come from F when traced back |
| **Screen / Heat test** | Can burn paper or form a bright Sun spot on screen | Cannot form a spot on a screen |

**📊 Chart — Real Image vs. Virtual Image (FIR vs. BEV)**
| Feature | Real Image (**FIR**) | Virtual Image (**BEV**) |
| --- | --- | --- |
| **Ray meeting** | Actual intersection of reflected rays | Apparent intersection (dotted backward extensions) |
| **Screen test** | **Can** be obtained on a screen | **Cannot** be obtained on a screen |
| **Orientation** | Always **Inverted** (upside down) | Always **Erect** (upright) |
| **Position** | **In front** of the mirror | **Behind** the mirror |

**Cornell cues (self-test):**
• Prove geometrically why f = R / 2 for a small-aperture concave mirror.
• Why do we call an image formed behind a mirror 'virtual'?
• Decode the memory tricks FIR and BEV.`,
    teacherTip: "Memorise **FIR** (Front, Inverted, Real) and **BEV** (Behind, Erect, Virtual) — if you know any ONE of the three letters in a mirror question, you instantly know the other two!",
    examTip: "Behind a mirror is opaque paint — zero light rays go there. Our brain traces diverging rays straight backward, perceiving a virtual image."
  },
  {
    id: "phy-rev-ch5-10",
    topicId: "ch5-light",
    type: "note",
    subtopic: "10. Ray Laws, Drawing Rules & Concave Mirror (All 6 Cases)",
    source: "revision",
    content: `**Executive summary:** Any two of the **4 Standard Ray Laws** locate the image in a ray diagram. A **concave mirror** produces 5 real & inverted (FIR) cases as the object moves from infinity to F, and 1 virtual, erect & magnified (BEV) case when the object is between F and P.

**Must know**
• **The 4 Ray Laws:**
  1. **Parallel → Focus:** Ray parallel to principal axis passes through F (concave) or appears to diverge from F (convex).
  2. **Focus → Parallel:** Ray through F (or aimed at F) reflects parallel to the principal axis.
  3. **CCTV Rule (C → Back to C):** Ray through C (or aimed at C) retraces its exact path back because any line through C is a radius (hits at 90°, ∠i = ∠r = 0°).
  4. **Via Pole (P):** Ray hitting P reflects at an equal angle on the opposite side of the principal axis (∠i = ∠r).
• **Why parallel rays converge at F instead of C:** A ray reflects straight back to C only if it hits along the normal (90°). A parallel ray hits the curved mirror at an angle ∠i to the normal (CM), so it reflects by ∠r = ∠i to the other side, crossing the axis halfway at F.
• **Strict Exam Drawing Conventions:** Reflecting curve faces left, back has hatch lines (////); **solid lines** = real rays/images; **dotted lines** = virtual extensions/normals; **arrows on every ray** (mandatory!); Object = **AB** (B on axis), Image = **A'B'**.`,
    explanation: `**📊 Chart — Image Formation by a Concave Mirror (All 6 Positions)**
| # | Object Position | Image Position | Image Size | Nature |
| --- | --- | --- | --- | --- |
| 1 | At infinity | At F | Highly diminished (point-sized) | Real & Inverted (FIR) |
| 2 | Beyond C | Between F and C | Diminished (smaller) | Real & Inverted (FIR) |
| 3 | At C | At C | **Same size** as object | Real & Inverted (FIR) |
| 4 | Between C and F | Beyond C | Magnified (enlarged) | Real & Inverted (FIR) |
| 5 | At F | At infinity | Highly magnified (enormous) | Real & Inverted (FIR) |
| 6 | **Between F and P** | **Behind the mirror** | **Magnified (enlarged)** | **Virtual & Erect (BEV)** |

**20-Second Pattern to Memorise All 6 Cases:**
• **Cases 1 → 5 (Real / FIR):** As object moves closer (Infinity → F), image moves farther (F → Infinity) and grows bigger (point → small → same → big → huge).
• **Reversible Pairs:** Case 1 (∞ ↔ F) reverses Case 5 (F ↔ ∞); Case 2 (Beyond C ↔ Between F & C) reverses Case 4; **Case 3 (At C)** is the exact balance point!
• **Case 6 (Between F & P):** Only virtual case — reflected rays diverge in front, so dotted extensions meet behind the mirror.

**Uses of Concave Mirrors (and WHY):**
• **Shaving / Makeup & Dentist's Mirrors:** Face/tooth held **between P and F (Case 6)** → virtual, erect, magnified image.
• **Torches, Searchlights & Car Headlights:** Bulb placed **at F (Case 5)** → reflects as a powerful parallel beam reaching far ahead.
• **Solar Furnaces & Cookers:** Sun rays from **infinity (Case 1)** converge at **F**, producing intense heat.
• **ENT Doctor's Head Mirror:** Focuses a bright, narrow beam into ear, nose, or throat.

**Cornell cues (self-test):**
• State all 4 Ray Laws, including why a ray through C retraces its path.
• Why do parallel rays meet at F instead of C?
• Where should an object be placed in front of a concave mirror to get (a) same-size real image, (b) virtual magnified image?`,
    teacherTip: "Notice the symmetry: Case 3 (At C) is the mirror's 'turning point' — before C images are smaller, at C same size, after C (towards F) images are bigger!",
    examTip: "Never forget arrows on BOTH incident and reflected rays in board/school exams — missing arrows cost marks."
  },
  {
    id: "phy-rev-ch5-11",
    topicId: "ch5-light",
    type: "note",
    subtopic: "11. Convex Mirror (B-E-S Rule), Image-Free Zone & Uses",
    source: "revision",
    content: `**Executive summary:** Regardless of where an object is placed in front of a **convex mirror**, the image always follows the **B-E-S Rule**: **B**ehind the mirror (Virtual), **E**rect (Upright), **S**mall (Diminished). In a **concave mirror**, **no image can ever form between F and P** in front of the mirror (image-free zone).

**Must know**
• **Convex Mirror "B-E-S" Rule:** Outward curve diverges rays so they never meet in front; dotted backward extensions always cross in the tight zone between P and F behind the mirror → **Always Virtual, Erect, Diminished**.
• **Why only 2 conditions for Convex Mirror (not 6):** F and C lie behind the reflecting surface, so in front there are no reference points — only "At Infinity" or "Between Infinity and P".
• **Can we get an image between F and P in a Concave Mirror?** **NO — never** (for any real object). Closest real image is at F (object at ∞). Moving object closer pushes the real image outward (F → ∞). Once the object crosses F (into P–F), rays diverge and the image jumps **behind** the mirror!
  *Proof (let f = −10 cm):* Object at ∞ → v = −10 cm (at F); Object at u = −20 cm → v = −20 cm; Object at u = −5 cm (between F & P) → v = +10 cm (behind mirror). *Result: v never falls between 0 and −10 cm.*`,
    explanation: `**📊 Chart — Two Object Conditions in a Convex Mirror**
| Condition | Object Position | How Rays Behave | Image Position | Image Size | Nature |
| --- | --- | --- | --- | --- | --- |
| **1** | At Infinity | Parallel rays diverge outward, trace back to F | At Focus (F), behind mirror | Highly diminished (point-sized) | Virtual & Erect (BEV) |
| **2** | Between Infinity & Pole (P) | Ray 1 (parallel) diverges from F; Ray 2 (aimed at C) retraces path | Between P and F, behind mirror | Diminished (smaller) | Virtual & Erect (BEV) |

**Uses of Convex Mirrors (and WHY):**
• **Vehicle Rear-View / Wing Mirrors:** Always gives an **erect** image (no confusion) and curves outward for a **wider field of view** (sees multiple traffic lanes at once).
• **Shop / ATM Security & Blind-Turn Road Mirrors:** Wide viewing angle covers long aisles and hairpin bends.
• **Street-Lamp Reflectors:** Diverges light from the bulb outward to illuminate a broad stretch of road.

**📊 Chart — Convex Mirror vs. Concave Mirror**
| Feature | Convex Mirror | Concave Mirror |
| --- | --- | --- |
| **Reflecting Surface** | Curved outward (bulging out) | Curved inward (caving in) |
| **Action on Light** | Diverging mirror (spreads rays) | Converging mirror (brings rays together) |
| **Position of F** | Behind mirror (Virtual focus) | In front of mirror (Real focus) |
| **Sign of Focal Length (f)** | **Always Positive (+)** | **Always Negative (−)** |
| **Nature of Image** | Always Virtual & Erect | Usually Real & Inverted (Virtual only between P & F) |
| **Size of Image** | Always Diminished | Diminished, Same Size, or Enlarged |

**Cornell cues (self-test):**
• State and explain the "B-E-S" Rule for a convex mirror.
• Prove that no real image forms between P and F in front of a concave mirror.
• Give two reasons why convex mirrors are preferred over plane mirrors as rear-view mirrors.`,
    teacherTip: "B-E-S (**B**ehind, **E**rect, **S**mall) works 100% of the time for every convex mirror question!",
    examTip: "Don't confuse placing an **object** between F and P (allowed!) with forming an **image** between F and P (impossible in front of a concave mirror!)."
  },
  {
    id: "phy-rev-ch5-12",
    topicId: "ch5-light",
    type: "note",
    subtopic: "12. Mirror Formula, Cartesian Sign Convention & Magnification",
    source: "revision",
    content: `**Executive summary:** The **Mirror Formula** (**1/f = 1/v + 1/u**) connects object distance (**u**), image distance (**v**), and focal length (**f**) using the **New Cartesian Sign Convention** (treating Pole P as origin (0,0)). **Linear Magnification (m = h'/h = −v/u)** reveals both nature (sign) and size (magnitude |m|).

**Must know**
• **Mirror Formula:** **1/f = 1/v + 1/u** (valid for both concave & convex mirrors of small aperture).
• **Numerical Rule:** Substitute signs (+ or −) **only for known quantities**; leave the unknown sign-free — the sign of your final answer tells you where the image forms (**−** = in front / real; **+** = behind / virtual).
• **5 Rules of New Cartesian Sign Convention:**
  1. **Pole (P)** is the origin (0, 0); Principal Axis is the X-axis.
  2. **Object is always on the left** (light travels left → right).
  3. **Direction of incident light (right of P) = Positive (+).**
  4. **Against incident light (left of P) = Negative (−).**
  5. **Up (above axis) = Positive (+); Down (below axis) = Negative (−).**
• **Linear Magnification (m):** **m = Height of Image (h') / Height of Object (h) = −v / u**. Pure number (**no unit**).
• **Decoding m (Split Sign & Number):**
  • **Sign (+ or −):** **+m** = Virtual & Erect; **−m** = Real & Inverted.
  • **Number |m|:** **|m| = 1** (same size); **|m| > 1** (enlarged); **|m| < 1** (diminished).`,
    explanation: `**📊 Chart — Quick Sign Cheat Sheet**
| Quantity | Concave Mirror | Convex Mirror | Why? |
| --- | --- | --- | --- |
| **Object distance (u)** | Always **−** | Always **−** | Object is always placed to the left of P |
| **Focal length (f)** | Always **−** | Always **+** | Concave F is in front (left); Convex F is behind (right) |
| **Image distance (v)** | **−** (Real) or **+** (Virtual) | Always **+** | Real = left of P; Virtual = right of P |
| **Object height (h)** | Always **+** | Always **+** | Object is placed upright above the axis |
| **Image height (h')** | **−** (Inverted) or **+** (Erect) | Always **+** | Inverted = below axis; Erect = above axis |

**Quick Magnification Examples:**
• **m = −3** → Negative = Real & Inverted; 3 = 3× taller than object (**Concave mirror**).
• **m = +0.4** → Positive = Virtual & Erect; 0.4 (< 1) = smaller than object (**Convex mirror**).
• **m = +1** → Positive = Virtual & Erect; 1 = same size (**Plane mirror**).

**Cornell cues (self-test):**
• State the Mirror Formula and the 5 rules of the New Cartesian Sign Convention.
• What does m = −2.5 tell you about the image and the mirror?
• Why is focal length f negative for a concave mirror and positive for a convex mirror?`,
    teacherTip: "Always decode magnification in 2 steps: **Step 1: Sign** (+ = Virtual & Erect, − = Real & Inverted) → **Step 2: Number |m|** (>1 big, =1 same, <1 small).",
    examTip: "In every mirror numerical, check **u is negative** and **f is − for concave, + for convex** before substituting into 1/f = 1/v + 1/u!"
  },

  // ============================================================
  // CHAPTER 6: HEAT TRANSFER (5.pdf – 6.pdf)
  // ============================================================
  {
    id: "phy-rev-ch6-01",
    topicId: "ch6-heat",
    type: "note",
    subtopic: "1. Heat vs. Temperature, Units & Absolute Zero",
    source: "revision",
    content: `**Executive summary:** **Heat** is the *total* thermal (kinetic) energy of all moving molecules in a body (SI unit: **Joule, J**), whereas **Temperature** is the *average* kinetic energy per molecule indicating degree of hotness/coldness (SI unit: **Kelvin, K**). **Heat flow depends strictly on temperature difference**, never on total heat.

**Must know**
• **Bucket vs. Boiling Cup:** A full bucket of warm water (40°C) holds **more total heat** than a small cup of boiling water (100°C) because it has billions more molecules. Yet pouring the cup into the bucket makes heat flow **from cup → bucket** because the cup has a **higher temperature**.
• **Heat Units:** SI unit = **Joule (J)**. CGS unit = **Calorie (cal)** (heat to raise 1 g of pure water by 1°C, 14.5°C→15.5°C).
• **Calorie ↔ Joule:** **1 cal = 4.186 J** (rounded to **4.2 J** in Class 8); **1 kcal = 1,000 cal = 4,186 J** (≈ **4,200 J**). *Quick rule: cal × 4.2 = J; J ÷ 4.2 = cal.*
• **Temperature Units:** SI unit = **Kelvin (K)** (*never write ° with K!*). Common scales: **°C** and **°F**.
• **Absolute Zero (0 K):** Lowest theoretically possible temperature (**0 K = −273.15°C ≈ −273°C = −459.67°F**) where all random molecular motion stops. Speed cannot be negative, so Kelvin cannot go below 0 K.`,
    explanation: `**📊 Chart — Heat vs. Temperature**
| Feature | Heat | Temperature |
| --- | --- | --- |
| **Nature** | Form of energy (**Cause**) | Thermal state (**Effect**) |
| **Molecular Meaning** | **Total** kinetic energy of all molecules | **Average** kinetic energy per molecule |
| **Depends on Mass?** | **Yes** (more mass = more heat) | **No** (independent of mass) |
| **Role in Heat Flow** | The energy that actually flows | Decides the **direction** of flow |
| **Instrument** | Calorimeter | Thermometer |
| **SI Unit** | **Joule (J)** | **Kelvin (K)** |

**Cornell cues (self-test):**
• Why does a bucket of water at 40°C have more heat than a cup of water at 100°C, yet heat flows from the cup to the bucket?
• Convert 500 cal into Joules (using 1 cal = 4.2 J).
• Define Absolute Zero and explain why nothing can be colder than 0 K.`,
    teacherTip: "Heat = Total wealth of a whole city; Temperature = Average wealth per person. A huge village (bucket) has more total money, but a millionaire (boiling cup) is still hotter!",
    examTip: "Never write **°K** — the SI unit is simply **K** (Kelvin)."
  },
  {
    id: "phy-rev-ch6-02",
    topicId: "ch6-heat",
    type: "note",
    subtopic: "2. Temperature Scales & Conversion Formulas",
    source: "revision",
    content: `**Executive summary:** The three temperature scales — **Celsius (°C)**, **Fahrenheit (°F)**, and **Kelvin (K)** — are calibrated between the freezing and boiling points of pure water and linked by the master formula: **C / 5 = (F − 32) / 9 = (K − 273.15) / 5**.

**Must know**
• **Master Conversion Formula:** **C / 5 = (F − 32) / 9 = (K − 273.15) / 5**
• **Direct Formulas for Numericals:**
  • **Celsius → Fahrenheit:** **F = (9/5)C + 32**
  • **Fahrenheit → Celsius:** **C = (5/9)(F − 32)**
  • **Celsius → Kelvin:** **K = C + 273.15** (or **C + 273**)
• **Why 9/5 and 32?** Between freezing and boiling of water, Fahrenheit has **180 divisions** while Celsius has **100 divisions** (**180/100 = 9/5**). Because Fahrenheit starts freezing at **32°F** instead of 0°C, you add or subtract 32 to align the starting points.`,
    explanation: `**📊 Chart — Comparison of Temperature Scales**
| Scale | Freezing Point of Water | Boiling Point of Water | Total Divisions |
| --- | --- | --- | --- |
| **Celsius (°C)** | 0°C | 100°C | 100 |
| **Fahrenheit (°F)** | 32°F | 212°F | 180 |
| **Kelvin (K)** | 273.15 K (273 K) | 373.15 K (373 K) | 100 |

**Cornell cues (self-test):**
• Write the master formula relating Celsius, Fahrenheit, and Kelvin.
• Explain why the factor 9/5 and the offset 32 appear when converting °C to °F.
• Convert 37°C (human body temperature) to °F and K.`,
    teacherTip: "Notice that Celsius and Kelvin both have **100 divisions**, so a **1°C rise = 1 K rise**! Only the starting zero shifts by 273.",
    examTip: "In numericals asking for a temperature *difference* (ΔT), ΔT in °C equals ΔT in K — you don't add 273 to a difference!"
  },
  {
    id: "phy-rev-ch6-03",
    topicId: "ch6-heat",
    type: "note",
    subtopic: "3. Three Modes of Heat Transfer (Conduction, Convection, Radiation)",
    source: "revision",
    content: `**Executive summary:** Heat transfers by **Conduction** (molecule-to-molecule vibration in solids), **Convection** (bulk movement of heated fluid particles in liquids & gases), and **Radiation** (infrared electromagnetic waves travelling without any medium, even through vacuum).

**Must know**
• **Conduction:** Tightly packed solid atoms vibrate faster when heated and pass energy to neighbours without moving from their positions. Metals conduct fastest because they also have **free electrons**.
• **Convection:** Heated fluid expands → becomes **less dense (lighter)** → rises upward. Cooler, denser fluid sinks to fill the gap → heats up → rises, forming a continuous **convection current**.
  *Applications:* **Sea breeze** (day) & **Land breeze** (night); **ACs mounted near the ceiling** (cold air sinks) while **room heaters sit on the floor** (warm air rises).
• **Radiation:** Every warm object emits **infrared (IR) waves** at the speed of light. **Dark, dull surfaces** absorb and emit radiation best; **shiny, white surfaces** reflect it (white clothes in summer, dark in winter). This is how the Sun's heat crosses the **vacuum of space**.`,
    explanation: `**📊 Chart — Conduction vs. Convection vs. Radiation**
| Mode | Definition | Medium Needed? | How Particles Behave | Main State of Matter |
| --- | --- | --- | --- | --- |
| **Conduction** | Heat passes molecule-to-molecule by direct contact | **Yes** | Particles vibrate faster in place; do not travel | Solids (fastest in metals) |
| **Convection** | Heat transfers by actual movement of heated fluid | **Yes** | Hot fluid rises, cold fluid sinks (convection currents) | Liquids & Gases (fluids) |
| **Radiation** | Heat travels as invisible EM (infrared) waves | **No** (works in vacuum) | No particles needed to carry energy | Vacuum & transparent media |

**Cornell cues (self-test):**
• Why do metals conduct heat much faster than wood or glass?
• Explain why air conditioners are placed near the ceiling while room heaters are kept near the floor.
• How does heat from the Sun reach Earth across empty space?`,
    teacherTip: "Pan on a stove shows all 3 at once: heat climbs the metal handle (**Conduction**), water circulates inside (**Convection**), and warmth radiates sideways from the flame (**Radiation**)!",
    examTip: "Always mention **free electrons** for metallic conduction, and **density difference (hot rises, cold sinks)** for convection."
  },
  {
    id: "phy-rev-ch6-04",
    topicId: "ch6-heat",
    type: "note",
    subtopic: "4. Vaporisation: Evaporation vs. Boiling & Cooling Effect",
    source: "revision",
    content: `**Executive summary:** **Vaporisation** (liquid → gas) occurs in two ways: **Evaporation** (slow, silent, surface-only, at any temperature below boiling point, causes cooling) and **Boiling** (rapid, noisy, bulk phenomenon with bubbles, at a fixed boiling point).

**Must know**
• **Why Evaporation Causes Cooling:** Only the fastest-moving (highest-energy) surface molecules escape into air. The left-behind liquid has **lower average kinetic energy** → its temperature drops → it absorbs heat from surroundings, making them feel cool.
• **5 Factors Affecting Rate of Evaporation:**
  1. **Surface Area (Direct):** Larger area → more surface molecules escape (tea cools faster in a saucer than a cup).
  2. **Temperature (Direct):** Higher heat → more molecules break intermolecular bonds (clothes dry faster in summer).
  3. **Wind Speed (Direct):** Moving air sweeps away hovering vapour (wet floor dries fast under a fan).
  4. **Humidity (Inverse):** High water vapour already in air slows escape (clothes dry slowly in monsoon).
  5. **Nature of Liquid:** Volatile liquids with weak intermolecular forces (acetone, spirit, petrol) evaporate much faster than water.
• **Why Towels Are Thick Yet Dry Fast (Terry Cloth Weave):** Thousands of tiny uncut vertical **terry loops** multiply true surface area several times for fast water absorption AND let air flow around individual threads for faster evaporation.`,
    explanation: `**📊 Chart — Evaporation vs. Boiling**
| Feature | Evaporation | Boiling |
| --- | --- | --- |
| **Temperature** | Any temperature below boiling point | Only at a **fixed temperature** (boiling point) |
| **Where it Happens** | **Surface phenomenon** (top layer only) | **Bulk phenomenon** (entire liquid) |
| **Speed** | Slow and silent | Rapid, vigorous, and noisy |
| **Bubbles Formed?** | **No** | **Yes** (vapour bubbles rise from bottom) |
| **Cooling Effect?** | **Yes** (causes cooling) | **No** (temperature stays steady at boiling point) |

**Daily-Life Examples of Cooling by Evaporation:**
• **Sweating & Cotton Clothes:** Cotton absorbs sweat and exposes it to air; sweat draws body heat to evaporate, cooling the skin.
• **Earthen Pot (Matka):** Water seeps through microscopic clay pores and evaporates using heat from the water inside.
• **Desert Cooler:** Warm dry air passes over wet pads, cooling the room (works poorly in humid monsoons).
• **Sprinkling Water on Hot Roofs / Spirit on Palm:** Evaporates rapidly by absorbing heat from the roof or skin.

**Cornell cues (self-test):**
• List 4 differences between Evaporation and Boiling.
• Explain at the molecular level why evaporation causes cooling.
• How do terry-cloth loops help a thick towel absorb water and dry faster?`,
    teacherTip: "Evaporation is like the fastest runners escaping a stadium through the top gate — the average speed of everyone left behind drops immediately!",
    examTip: "4 of the 5 factors increase evaporation directly (Surface area, Temp, Wind, Volatility); only **Humidity** is **inversely** proportional."
  },
  {
    id: "phy-rev-ch6-05",
    topicId: "ch6-heat",
    type: "note",
    subtopic: "5. Latent Heat & Laws of Boiling",
    source: "revision",
    content: `**Executive summary:** **Latent Heat ("Hidden Heat")** is the heat absorbed or released during a change of state **without any change in temperature**, because all supplied energy goes into breaking intermolecular forces rather than speeding up molecules. A liquid **boils** when its internal vapour pressure equals external atmospheric pressure.

**Must know**
• **Latent Heat of Fusion (Melting):** Heat absorbed to convert solid → liquid at its melting point with constant temperature (ice at 0°C → water at 0°C).
• **Latent Heat of Vaporisation (Boiling):** Heat absorbed to convert liquid → gas at its boiling point with constant temperature (water at 100°C → steam at 100°C).
• **Classic "Give Reason" Exam Questions:**
  • **Steam at 100°C causes worse burns than boiling water at 100°C:** Steam stores extra **latent heat of vaporisation**; on hitting skin and condensing, it dumps that extra hidden heat onto the skin.
  • **Ice at 0°C cools a drink better than water at 0°C:** Ice absorbs extra **latent heat of fusion** from the drink just to melt into 0°C water, pulling out far more heat.
• **3 Laws of Boiling:** (1) Pure liquid boils at a fixed temperature at standard pressure (water = 100°C at 1 atm); (2) Temperature stays constant during boiling until all liquid vaporises; (3) Boiling point changes with **external pressure**, **dissolved impurities**, and **nature of liquid**.`,
    explanation: `**Factors Affecting Boiling Point (and Exam Trap!):**
• **1. External Pressure (Direct):**
  • *Higher Pressure → Higher Boiling Point:* **Pressure cooker** traps steam → pressure rises → water boils at **~120°C** → food cooks faster.
  • *Lower Pressure → Lower Boiling Point:* On **high mountains**, low air pressure lets water boil at **~90°C** → water isn't hot enough, so open-pot cooking takes longer.
• **2. Dissolved Salt / Non-Volatile Impurities (Raises Boiling Point):** Salt particles attract water molecules tightly, blocking bubble formation → salty water boils **above 100°C**. *(Bonus: dissolved salt also lowers the freezing point, so salt is spread on icy roads to melt snow!)*
• **3. Flame Temperature (Common Exam Trap!):** Turning a gas stove flame higher **does NOT raise** the boiling point of pure water above 100°C — extra heat only makes water boil **faster** (higher rate of steam formation), while temperature stays locked at 100°C.

**Cornell cues (self-test):**
• Why does temperature stay constant during melting and boiling even though heat is continuously supplied?
• Why does steam at 100°C cause more severe burns than boiling water at 100°C?
• Does turning the stove flame up increase the boiling point of water? Explain.`,
    teacherTip: "'Latent' means hidden — a thermometer can't see it because the heat is busy breaking molecular bonds instead of making molecules move faster!",
    examTip: "Pressure cooker = **higher pressure → higher boiling point (~120°C)**; Mountains = **lower pressure → lower boiling point (~90°C)**."
  },
  {
    id: "phy-rev-ch6-06",
    topicId: "ch6-heat",
    type: "note",
    subtopic: "6. Thermal Expansion in Solids & Linear Expansion Formula",
    source: "revision",
    content: `**Executive summary:** **Thermal expansion** is the increase in size (length, area, or volume) of a substance on heating, because molecules gain kinetic energy, vibrate faster, and push farther apart (cooling reverses this). Solids show **Linear (α)**, **Superficial (β = 2α)**, and **Cubical (γ = 3α)** expansion in the ratio **1 : 2 : 3**.

**Must know**
• **Three Types in Solids:**
  • **Linear (1D):** Length increases (thin rods, wires, rails) — coefficient **α**.
  • **Superficial / Area (2D):** Surface area increases (flat metal sheets, plates) — **β = 2α**.
  • **Cubical / Volumetric (3D):** Volume increases (cubes, spheres, blocks) — **γ = 3α**.
  • **Ratio:** **α : β : γ = 1 : 2 : 3**.
• **Linear Expansion Formulas:**
  • Increase in length: **ΔL = L₀ α ΔT** (where ΔL = L − L₀, ΔT = T_final − T_initial)
  • Final length: **L = L₀(1 + α ΔT)**
  • Coefficient of linear expansion: **α = ΔL / (L₀ ΔT)** (unit: **per °C** or **K⁻¹**).
• **Definition of α:** Increase in length per unit original length for a **1°C rise in temperature**.
• **3 Factors Linear Expansion Depends On:** (1) **Original length (L₀)** (ΔL ∝ L₀); (2) **Rise in temperature (ΔT)** (ΔL ∝ ΔT); (3) **Nature of material (α)** (brass has weaker bonds than iron, so brass expands more for the same heating).`,
    explanation: `**📊 Chart — Types of Thermal Expansion in Solids**
| Type of Expansion | Dimension | Seen Mostly In | Relation to α |
| --- | --- | --- | --- |
| **Linear** | Length (1D) | Thin rods, metal wires, rails | 1α |
| **Superficial (Area)** | Surface area (2D) | Flat metal sheets, plates | β = 2α |
| **Cubical (Volumetric)** | Volume (3D) | Solid cubes, spheres, blocks | γ = 3α |

**Cornell cues (self-test):**
• Explain at the particle level why solids expand on heating and contract on cooling.
• State the formula for ΔL and list the three factors linear expansion depends on.
• What is the ratio α : β : γ for a solid?`,
    teacherTip: "1D = 1α (Linear), 2D = 2α (Area/Superficial), 3D = 3α (Volume/Cubical) — just match the dimension number!",
    examTip: "Always state the unit of α as **°C⁻¹** or **K⁻¹** in numericals and definitions."
  },
  {
    id: "phy-rev-ch6-07",
    topicId: "ch6-heat",
    type: "note",
    subtopic: "7. Expansion in Liquids & Gases + Bimetallic Strip",
    source: "revision",
    content: `**Executive summary:** Liquids and gases have no fixed shape, so they show **only cubical (volume) expansion** — gases expand far more than liquids, which expand more than solids. When heating a liquid in a flask, **Real Expansion = Apparent Expansion + Expansion of Container**. A **bimetallic strip** (brass + steel riveted together) bends because brass expands/contracts more than steel.

**Must know**
• **Why liquid level dips slightly first on heating:** Heat reaches the solid container first → container expands → liquid level drops briefly → then heat reaches the liquid → liquid expands much more than the solid → level rises high (**apparent expansion**).
• **Real vs. Apparent Expansion:** **Real Expansion = Apparent Expansion + Expansion of Container**.
• **Special Property of Gases:** Unlike solids and liquids (where every material has its own α/γ), **all gases expand equally** for the same temperature rise at constant pressure.
• **Bimetallic Strip (Brass + Steel):**
  • **On Heating:** Brass expands **more** than steel → strip bends with **brass on the outer (convex) side** and steel on the inner (concave) side.
  • **On Cooling:** Brass contracts **more** than steel → bends the opposite way (**brass on inner concave side**, steel on outer convex side).
• **Main Applications:** **Thermostat** (automatic switch in electric irons, geysers, ovens, fridges — bends away to break circuit when hot) and **Fire Alarm** (heat bends strip towards contact to complete circuit and ring bell).`,
    explanation: `**📊 Chart — Expansion Comparison: Solids vs. Liquids vs. Gases**
| State | Intermolecular Force | Amount of Expansion (same heat) | Why? |
| --- | --- | --- | --- |
| **Solids** | Strongest | Least | Tightly packed particles only vibrate in place |
| **Liquids** | Moderate | More than solids | Particles slide past each other more easily |
| **Gases** | Negligible (weakest) | **Most** (far greater than liquids) | Particles are far apart and move freely at high speed |

**Cornell cues (self-test):**
• Why does the level of a liquid in a glass flask dip slightly before rising when heated?
• Write the formula connecting Real Expansion and Apparent Expansion.
• Which metal sits on the outer (convex) curve when a brass–steel bimetallic strip is heated, and why?`,
    teacherTip: "Remember: in a bimetallic strip, **Brass is the Boss of Bending** — it stretches longest when heated (goes on the outside) and shrinks shortest when cooled (goes on the inside)!",
    examTip: "In thermostat vs. fire alarm questions: thermostat **breaks** the circuit on heating; fire alarm **completes** the circuit on heating."
  },
  {
    id: "phy-rev-ch6-08",
    topicId: "ch6-heat",
    type: "note",
    subtopic: "8. Applications of Expansion & Anomalous Expansion of Water",
    source: "revision",
    content: `**Executive summary:** Thermal expansion is managed in bridges, rails, wires, and glassware to prevent damage, and harnessed in thermostats, jar lids, wheel rims, rivets, and thermometers. **Water shows anomalous expansion between 0°C and 4°C**: it contracts on heating from 0°C → 4°C and reaches **maximum density (1000 kg/m³ or 1 g/cm³) at 4°C** — saving aquatic life in freezing winters.

**Must know**
• **Managing Unwanted Expansion:**
  • **Gaps between railway tracks:** Allow steel rails to expand in summer without sideways **buckling** and derailing trains.
  • **Steel bridges on rollers:** One end fixed, other on rollers with expansion gap so bridge lengthens/shortens without cracking pillars.
  • **Sagging overhead cables:** Hung loosely in summer so winter contraction tightens them safely instead of snapping.
  • **Cracking of thick glass with boiling water:** Glass is a poor conductor — inner layer heats and expands fast while outer layer stays cold → stress cracks it. (**Pyrex glass** resists because its **α** is extremely low.)
• **Useful Applications:** Running hot water over a **tight metal jar lid** (metal expands more than glass); heating **iron rims** to slip onto wooden cart wheels and cooling for a tight grip; **red-hot rivets** pulling steel boiler/ship plates leak-proof on cooling; **mercury/alcohol thermometers**; **hot-air balloons**.
• **Anomalous Expansion of Water (0°C to 4°C):**
  • Heating 0°C → 4°C: Open cage-like ice clusters collapse → molecules pack closer → **volume decreases, density increases**.
  • **At 4°C:** **Minimum volume** and **maximum density (1000 kg/m³ = 1 g/cm³)**.
  • Above 4°C: Behaves normally (expands, density drops).`,
    explanation: `**How Anomalous Expansion Saves Aquatic Life in Winter (4 Steps):**
• **1.** Cold air cools surface water; down to **4°C**, cooler water becomes denser and sinks until the whole lake reaches **4°C**.
• **2.** Cooling further from **4°C → 0°C**, water **expands** and becomes **lighter (less dense)** — so it stops sinking and stays on top.
• **3.** Top layer freezes at **0°C** into ice, which floats (ice is less dense than liquid water).
• **4.** **Ice is a poor conductor of heat**, acting as an insulating blanket that keeps deep water liquid at **4°C** so fish and plants survive all winter.

**Everyday Consequence — Bursting of Water Pipes:**
• In sub-zero winters, water inside metal pipes freezes into ice, expanding by **~9%**. Because the rigid pipe cannot stretch, the outward pressure cracks or bursts the pipe.

**Cornell cues (self-test):**
• Why are gaps left between railway tracks and one end of steel bridges placed on rollers?
• Why does thick ordinary glass crack when boiling water is poured into it, whereas Pyrex does not?
• Explain in 4 steps how water's maximum density at 4°C allows fish to survive in frozen lakes.`,
    teacherTip: "4°C is water's 'tightest squeeze' — maximum density (1000 kg/m³), minimum volume. Below 4°C it swells up like a sponge, which is why ice floats and keeps the bottom at 4°C!",
    examTip: "In 'aquatic life' questions, always include: (1) max density at 4°C, (2) 4°C→0°C expands & stays on top, (3) ice floats & is a **poor conductor of heat**."
  }
];
