# RT-Altklausuren, Aufgabe 2 (F15 – F26) im Visingenium-Regelkreis

Für jede Aufgabe 2 der Altklausuren steht hier, welche Blöcke man eingibt, welche Werte (aus der Musterlösung) man einsetzt und wo man das Ergebnis abliest. Die Werte mit ✓ habe ich mit der Rechen-Engine nachgerechnet.

**Wichtig vorab:** Der Simulator **rechnet** mit gegebenen Übertragungsfunktionen. Das **Ablesen von Parametern aus einem gedruckten Bode-Diagramm** (K, ω₀, D, T aus Asymptoten und Korrekturtabelle) nimmt er dir nicht ab. Der sinnvolle Ablauf:

1. Parameter auf Papier aus dem Bode-Diagramm der Klausur bestimmen.
2. Im Simulator eingeben und prüfen: Sieht der Bode-Plot aus wie in der Klausur? Stimmen α_R, A_R, ω_d?
3. Abweichungen sind normal: Die Musterlösungen lesen grafisch bzw. mit Asymptoten ab, der Simulator rechnet exakt. Einige Grad Unterschied bei α_R sind kein Fehler.

---

## 0. Die Werkzeuge

### Seite „Regelkreis“ (`/control`), das Hauptwerkzeug

| Bereich | Was er liefert |
|---|---|
| **Vorwärtszweig / Rückführzweig** | Blöcke in Reihe. Pro Block: Typ, Parallelzweig, lokale Rückführung |
| **Blocktyp „Formel (s oder jω, eigene Parameter)“** (neu) | Übertragungsfunktion wie in der Klausur tippen, z. B. `K_S*w_0^2/((jw)^2+2*D*w_0*jw+w_0^2)`. Jeder Parameter bekommt ein eigenes Feld, Werte dürfen Brüche sein (`2/3`) |
| **Kennwerte oben** | Stabilität, T(0), e_∞, Überschwingen, Anstiegs- und Ausregelzeit, Phasenrand α_R mit ω_c (= ω_d), Amplitudenreserve mit ω₁₈₀ (= ω_π) |
| **Bode-Diagramm von L(jω)** | offener Kreis G₀ = G_R·G_S, Betrag und Phase; Werte per Maus-Tooltip |
| **Nyquist-Ortskurve von L(jω)** | für das vollständige Nyquist-Kriterium (Umläufe um −1) |
| **Pol-Nullstellen** | wahlweise von T(s), L(s) oder G_F(s) |
| **Kennwerte (Frequenzbereich)** | ob das vereinfachte Nyquist-Kriterium anwendbar ist (Anzahl Pole rechts / im Ursprung); Regelfaktor R = 1/(1+K₀); T_t,max = α_R/ω_d; das K für einen **Ziel-Phasenrand**; K_krit und T_krit mit Ziegler–Nichols-Werten; das T_t für eine **gewünschte Amplitudenreserve**; Abtastzeit (quasikontinuierlich, Totzeit T/2) |
| **Routh–Hurwitz** | charakteristisches Polynom mit Routh-Tabelle |
| **Sprungantwort / Gewichtsfunktion** | h(t) und g(t) |
| **Spaltenbreite** (neu) | Trennlinie zwischen Eingabe und Diagrammen ziehen (Doppelklick = Standard) |

### Formel-Syntax (Kurzfassung)

| Du schreibst | bedeutet |
|---|---|
| `jw`, `jω`, `j*w` oder `s` | Frequenzvariable (jω wird intern zu s) |
| `w_0`, `w0`, `ω₀` | Parameter ω₀ |
| `K_S`, `T_A`, `T_{v1}`, `D`, `zeta` | Parameter, jeder bekommt ein Eingabefeld |
| `2Ds`, `T jw` | Multiplikation ohne `*` |
| `1/Ts` | 1/(T·s): ohne `*` bindet stärker als `/` |
| `0,5` oder `0.5` | beides geht |
| `e^(-T_t*jw)` oder `exp(-T_t*s)` | Totzeit |

### Weitere Seiten

* **Bode-Diagramm** (`/bode`): Faktoren (K, I, D, PT1, Nullstelle, Allpass-Nullstelle, instabiler Pol, PT2, Totzeit) einzeln, **exakt oder als Asymptoten**, dazu der Zeiger (Eingangszeiger × |G|, um φ gedreht).
* **Simulator** (`/control-sim`): freier Wirkungsplan mit Quellen (Sinus, Sprung …) und Scope. Gut für „Eingang u(t) = sin(ωt), wie sieht y(t) aus?“.

**Faustregel A_R:** Für eine gewünschte Amplitudenreserve A_R nimmt man K = K_krit / A_R; K_krit steht in „Kennwerte“.

---

## F26 (04.03.2026): Zeiger, Anfangssteigung, G₂ bestimmen

**Gegeben:** stabiles G(jω) als Bode-Diagramm, G = G₁·G₂, G₂ = K·((jω)+η)·ω₀² / ((jω)² + 2Dω₀(jω) + ω₀²).
**Lösung:** η = 0, ω₀ = 2 s⁻¹, K = 0,5; Zeiger |G(j2)| ≈ 2,25, φ ≈ −135°; ḣ(0⁺) = −4.

* **c) G₂ prüfen:** ein Formelblock `K*(jw + eta)*w_0^2/((jw)^2 + 2*D*w_0*jw + w_0^2)` mit K = 0,5, eta = 0, w_0 = 2, D z. B. 0,5. Phase startet bei +90°, geht bei ω₀ = 2 durch 0°; |G₂(j0,1)| = 0,05 ✓.
* **a) Zeiger:** Bode-Seite, G als Faktoren eingeben, Zeiger bei ω = 2 s⁻¹ mit Eingangsphase 45°.
* **b) Anfangssteigung:** auf „Impuls g(t)“ umschalten: g(0⁺) = ḣ(0⁺). Dafür muss das vollständige G eingegeben sein.
* **Grenze:** G₁ ist nur als Phasengang gegeben, das bleibt Papierarbeit.

---

## H25 (13.08.2025): PD-Regler an PT2 · Allpass

**Gegeben:** G_S(jω) = K_S·ω₀²/((jω)²+2Dω₀jω+ω₀²)·(1−T_A jω)/(1+T_A jω); später G_R = K_R(1+T_v jω).
**Lösung:** K_S = 4, ω₀ = 2, D = 0,5, T_A = 0,2 s; mit G_R = 1 instabil; T_v = 2/3 s, K_R = 1/4; T = 0,1 s ist in Ordnung.

Beispiel **„Klausur: PD-Regler K_R(1 + T_v jω) an PT2 · Allpass (Formeleingabe)“** laden:
* Block R: `K_R*(1 + T_v*jw)` mit K_R = 0,25, T_v = 2/3
* Block S: `K_S * w_0^2/((jw)^2 + 2*D*w_0*jw + w_0^2) * (1 - T_A*jw)/(1 + T_A*jw)` mit 4 / 2 / 0,5 / 0,2

| Teil | Vorgehen | Simulator zeigt |
|---|---|---|
| a) | R auf K_R = 1, T_v = 0; Bode-Plot mit der Klausur vergleichen | Form wie in der Klausur |
| b) | K_R = 1, T_v = 0 | **instabil** ✓, ω₁₈₀ ≈ 2,74 s⁻¹, A_R ≈ 0,41 |
| c) | K_R = 1/4, T_v = 2/3 | stabil ✓, ω_d ≈ 3,3 s⁻¹, α_R ≈ 41,5° (Klausur grafisch ≈ 55°) |
| d), e) | „Kennwerte“: **Abtastzeit T = 0,1 s** | Phasenverlust ω_d·T/2 ≈ 9,5°, bleibt stabil ✓ |

---

## F25 (01.03.2025): P-Regler, Reserven, PI-Vergleich, Tiefpassfilter

**Gegeben:** G₀ = K_R·G_S als Bode-Diagramm, Messsignale u(t), y(t); später Filter G_F.
**Lösung:** ω = 0,5 s⁻¹, K_R = 15; A_R = ∞, α_R ≈ 60° bei ω_d = 5 s⁻¹; PI mit T_n = 10 s ändert fast nichts; G_F = 1/(1 + T_F jω), T_F = √3/10 ≈ 0,17 s.

* G_S ist **nur grafisch** gegeben: erst aus dem Bode-Diagramm schätzen und als Formelblock eingeben.
* **c)** Amplitudenreserve „–“ (= ∞), Phasenrand bei ω_c ablesen.
* **d)** Block R auf **PI** mit K = 15, T_i = 10, Reserven vergleichen.
* **e)** Rückführzweig → Block: `1/(1 + T_F*jw)` mit T_F = 0,173. |G₀(j10)| sinkt auf etwa 0,2, T(0) bleibt gleich.
* Rauschen prüfen: Simulator-Seite, Sinus mit ω = 10 s⁻¹ auf die Messung addieren, Amplitude an y ablesen (≈ 25 %).

---

## H24 (27.08.2024): PI-Regler + Totzeit + PT2, Lead-Kompensation

**Gegeben:** Totzeit T_t, PT2 (D, ω₀), PI-Regler (K, T_n), Kompensationsglied G_K = (T₁jω+1)/(T₂jω+1).
**Lösung:** ω₀ = 0,5 s⁻¹, T_n = 5 s, K = 2, T_t = 0,05 s; R = 0, A_R ≈ 9, α_R ≈ 30°; T₁ = 2 s, T₂ ≈ 0,25 s.

* Block 1: Typ **PI**, K = 2, T_i = 5
* Block 2: `K_P*w_0^2/((jw)^2 + 2*D*w_0*jw + w_0^2) * e^(-T_t*jw)` mit w_0 = 0,5, T_t = 0,05; D und K_P aus deinem Ablesen
* **b)** „Kennwerte“: Regelfaktor (I-Anteil → R = 0), A_R, α_R. Die Totzeit wird in Bode und Nyquist exakt gerechnet.
* **c, d)** Block `(T_1*jw + 1)/(T_2*jw + 1)`: zuerst T₂ = 0 (nur Nullstelle), T₁ so, dass sich ω_d verdoppelt; dann T₂ ändern bis α_R ≈ 65°.

---

## F24 (01.03.2024): Sinusantwort, Regler aus G₀ − G_S, vollständiges Nyquist

**Lösung:** y(t) = 2·sin(0,3t − 0,386π); G_R = 2(jω+4)/(jω) (PI); a ≈ 0,5, b ≈ 3 s⁻¹; vereinfachtes Kriterium nicht anwendbar; **instabil**.

* **b)** Block R: `2*(jw + 4)/jw` (oder PI mit K = 2, T_i = 0,25).
* G_S aus dem Bode-Diagramm schätzen (die Phase schneidet −180° zweimal).
* **c)** „Kennwerte“ meldet, ob das vereinfachte Kriterium anwendbar ist.
* **e)** Nyquist-Plot: Umläufe um −1 zählen, mit „Stabilität“ und den Polen von T(s) vergleichen.
* **a)** Simulator-Seite: Sinus ω = 0,3 s⁻¹ → G_S → Scope.

---

## H23 (22.08.2023): PI-Regler, PT2-Strecke, K für α_R = 75°, maximale Totzeit

**Gegeben:** G_R = 0,2·(1 + 1/(2jω)), G_S = K_S ω₀²/((jω)²+2Dω₀jω+ω₀²), P-Element K, Totzeit.
**Lösung:** PI; K_S = 5, ω₀ = 2, D = 1; K = 2; T_t,max ≈ 2,27 s.

* Block R: `0.2*(1 + 1/(2jw))`
* Block S: `K_S*w_0^2/((jw)^2 + 2*D*w_0*jw + w_0^2)` mit 5 / 2 / 1
* Block K: **P**, K = 2 → **α_R ≈ 74,7°** ✓ (oder K = 1 und Ziel-Phasenrand 75°: K_neu wird angezeigt)
* **e)** K = 1: α_R ≈ 104° bei ω_d ≈ 0,82 s⁻¹ → **T_t,max ≈ 2,2 s** ✓. Probe: Block `e^(-T_t*jw)` mit T_t = 2,2 → α_R ≈ 0°.

---

## F23 (01.03.2023): PT2 aus Messungen, A_R = 2 → α_R

**Lösung:** K = 2, D = 0,2; G₁ ist PD-Glied; K_R = 2 für A_R = 2, α_R ≈ 37°.

* **a)** `K/((jw)^2 + 2*D*jw + 1)` mit K = 2, D = 0,2: Resonanz |G(j1)| = 5, φ = −90° bei ω₀ = 1.
* Für **b, c)** G₁ und T_t aus dem Bode-Diagramm ergänzen: `(1 + T_v*jw)` und `e^(-T_t*jw)`.
* **c)** K_R = K_krit/2 (K_krit aus „Kennwerte“), eintragen, α_R ablesen.

---

## H22 (20.08.2022): PT2 mit Totzeit, PDT1-Regler, R < 0,1 und A_R > 2

**Lösung:** K_S = 2, ω₀ = 0,5, D = 0,2, T_t = 0,1 s; PDT1 mit K_R = 1, T₁ = 2 s, T₂ = 0,1 s; 4,5 < K_R < 5; für beliebige Totzeit K_R < 1/7.

* Block S: `K_S*w_0^2/((jw)^2 + 2*D*w_0*jw + w_0^2)*e^(-T_t*jw)` mit 2 / 0,5 / 0,2 / 0,1
* Block R: `K_R*(T_1*jw + 1)/(T_2*jw + 1)` mit 1 / 2 / 0,1
* **c)** K_R = 1: **A_R ≈ 10,9** ✓ (|G₀(jω_π)| ≈ 0,1) → K_R < 5; R = 1/(1 + 2K_R) < 0,1 → K_R > 4,5. Mit K_R = 4,7 beide Bedingungen in „Kennwerte“ prüfen.
* **d)** Maximum von |G₀| im Bode-Plot ablesen (≈ 7 bei K_R = 1) → K_R < 1/7.

---

## F22 (31.03.2022): PI-Regler aus der Ortskurve, maximale Totzeit

**Lösung:** G_R = (2 + 2jω)/(jω); T_t < 0,6 s.

* Block R: `(2 + 2*jw)/jw`; Block S: `5/(1 + 5*jw)*e^(-T_t*jw)`
* **b)** Ortskurve von G_R: S vorübergehend auf P mit K = 1 → Nyquist zeigt G_R (Re = 2).
* **d)** T_t = 0: ω_d ≈ 2,19 s⁻¹, α_R ≈ 70,7° → **T_t,max ≈ 0,56 s**; mit T_t = 0,6 ist α_R ≈ −4,6° ✓

---

## H21 (30.08.2021): Integrator mit Allpass, α_R = 45°, Ziegler–Nichols

**Lösung:** K = 0,1 für α_R = 45°; K_krit = 0,25, nach Z–N K = 0,125.

* Block R: **P**; Block S: `2/jw * (1 - 2*jw)/(1 + 2*jw)`
* **c)** K = 0,1 → **α_R ≈ 46°** bei ω_d = 0,2 s⁻¹ ✓
* **d)** K = 1 → A_R = 0,25 → **K_krit = 0,25** bei ω₁₈₀ = 0,5 s⁻¹ ✓; Z–N-Werte in „Kennwerte“

---

## F21 (03.05.2021): PID aus Differentialgleichung, PD-Fall, Strecke bestimmen

**Lösung:** PID; G_R = K_R(1 + T_R,2 jω + T_R,1T_R,2(jω)²)/(T_R,2 jω); K ≈ 0,19; G_S = 20/(5(jω)³ + 3(jω)² + 20,4jω + 4).

* **b)** `K_R*(1 + T_2*jw + T_1*T_2*(jw)^2)/(T_2*jw)`, die Vorschau zeigt den Bruch.
* **e)** Block S: `K_g*w_0^2/(((jw)^2 + 2*D*w_0*jw + w_0^2)*(T*jw + 1))` mit 5 / 2 / 0,1 / 5 (ergibt genau das Polynom der Lösung).
* **c, d)** Block R: `2*(1 + 5*jw)`, Block K: P.
  **Achtung:** Wegen D = 0,1 geht |G₀| mehrfach durch 1. Der Simulator nimmt den letzten Durchtritt und zeigt bei K = 0,19 nur α_R ≈ 10°; die Klausur rechnet mit dem Punkt φ = −135°. Gutes Beispiel, warum man bei kleinem D vorsichtig sein muss.

---

## H20 (31.08.2020): PI-Regler, Pole ergänzen, A_R = 4, α_R = 45°

**Lösung:** G_R = 0,04(1 + 1/(0,2jω)); PT2-Anteil ω₀ = 2, D = 0,707; K_d ≈ 1/3, K_e ≈ 0,83; R = 0.

* Block R: `0.04*(1 + 1/(0.2*jw))`
* Block S: `K_S*(1 - jw)*w_0^2/((jw)^2 + 2*D*w_0*jw + w_0^2)` mit w_0 = 2, D = 0,707; K_S so, dass |G₀(jω_π)| ≈ 0,75 bei K = 1 (also K_S ≈ 3)
* Block K: P
* **b)** Pol-Nullstellen auf **G_F(s)**: Pole −1,41 ± 1,41j, Nullstelle +1
* **d)** K = K_krit/4; **e)** Ziel-Phasenrand 45°; **f)** e_∞ = 0 (I-Anteil)

---

## F20 (21.02.2020): PI aus Bode, Kaskaden-Strecke, Korrekturtabelle

**Lösung:** K = 2, K_I = 8 s⁻¹; K₁ = 1, K₂ = 4, K₃ = 8; |G₀(j2)| = 8√5 ≈ 17,9; neu K = 2/9, K_I = 8/9 (Asymptoten) bzw. K = 1/10, K_I = 2/5 (exakt).

* Block R: `K + K_I/jw` mit 2 / 8; Block S: `8/((jw)^2 + jw + 4)`
* **b)** Wirkungsplan nachbauen: Block `K_1/jw` mit **lokaler Rückführung**, Block `K_3/jw` usw.; die Blockschaltbild-Umformung zeigt die Reduktion.
* **d)** Tooltip bei ω = 2: exakt ≈ 17,9 statt 8 aus den Asymptoten.
* **e)** Mit den Asymptotenwerten (2/9, 8/9) zeigt der Simulator **instabil** ✓, mit den exakten (0,1 / 0,4) **stabil** ✓. Genau das ist der Punkt: Bei D = 0,25 sind Asymptoten nahe ω₀ ungenau.

---

## H19 (29.08.2019): DT1 aus der Ortskurve, G₂ aus Bode, K_R für A_R ≥ 2

**Lösung:** G₁ = 3jω/(1 + jω), G₂ = 50(1 + jω)(1 − 0,1jω)/((1 + 20jω)(1 + 5jω)); K_R,max = 10/3.

* Block R: P, K = 10/3 (Bruch geht als Eingabe)
* Block G1: `3*jw/(1 + jw)`; Block G2: `50*(1 + jw)*(1 - 0.1*jw)/((1 + 20*jw)*(1 + 5*jw))`
* **a)** Nur G1 lassen → Nyquist = Ortskurve von G₁ (Halbkreis, ω = 1 bei 45°).
* **d)** Die Phase erreicht −180° erst für ω → ∞, daher zeigt der Simulator keine Amplitudenreserve; die Klausur rechnet mit dem Grenzwert von |G₀| für ω → ∞ (im Bode-Plot ablesen).

---

## F19 (25.02.2019): PID-Regler, stabil für alle K_R

**Lösung:** G₁: ω₀ = 2, D = 0,707, K = 0,5; G_R = 1 + 1/(20jω) + 0,05jω; stabil für alle K_R > 0; α_R → 90° für K_R → 0 und → ∞.

* Block R: **PID** (Haken „ideal“) K = 1, T_i = 20, T_d = 0,05, oder `K_R*(1 + 1/(T_n*jw) + T_v*jw)`
* Block S: `K*w_0^2/((jw)^2 + 2*D*w_0*jw + w_0^2)` mit K = 2 (= 0,5·4), w_0 = 2, D = 0,707
* **d)** stabil ✓; **e)** K_R = 0,001 und K_R = 1000 probieren: α_R nähert sich 90°.

---

## H18 (05.09.2018): PI-Regler aus DGL, Ziegler–Nichols prüfen

**Lösung:** G_R = (3 + 2jω)/(jω); stabil, R = 0; K_krit ≈ 4,44, T_krit ≈ 0,79 s → Z–N ergibt etwa den gegebenen Regler.

* Block R: `(3 + 2*jw)/jw`
* G_S nur als Bode-Diagramm gegeben: schätzen (φ_S = −180° bei ω ≈ 8 s⁻¹, |G_S| ≈ 0,225 dort).
* **e)** R auf P, K = 1: „Kennwerte“ zeigt K_krit, T_krit und die Z–N-PI-Werte; mit dem gegebenen Regler vergleichen.

---

## F18 (28.02.2018): Lead-Regler, Grenzwertsätze, α_R = 90°

**Lösung:** g₀(∞) = 0, ġ₀(0) = 320K; stabil für 0 < K < ∞; K ≈ 0,45 für α_R = 90°.

* Block R: `(K*jw + 10)/(jw + 40)` mit K = 2 (Teil b); Block S: `20*16/((jw)^2 + 8*jw + 16)`
* **a)** Die Grenzwertsätze für G₀ rechnet man von Hand; die Gewichtsfunktion im Simulator gehört zum geschlossenen Kreis.
* **c)** K variieren (0,01 … 1000): immer stabil, keine Amplitudenreserve („–“) ✓.
* **d)** K ändern und α_R beobachten. Bei K = 0,45 zeigt der Simulator α_R ≈ 61°: Die Lösung vernachlässigt, dass sich die Reglerphase mit K mitändert.
* **e)** Block `1/jw` hinzufügen: die Phase sinkt überall um 90°, 90° Phasenrand ist nicht mehr erreichbar.

---

## H17 (11.09.2017): Strecke 3. Ordnung mit RHP-Nullstelle

**Lösung:** a = 25; Pole reell (D = 1), Nullstelle bei +0,5; R ≤ 0,2 braucht K ≥ 1,33, α_R ≥ 45° braucht K ≤ 1,2 → nicht gleichzeitig.

* Block R: P; Block S: `(75 - 150*jw)/(10*(jw)^3 + 101*(jw)^2 + 260*jw + a)` mit a = 25
* **b)** Pol-Nullstellen auf **G_F(s)**: Pole −5 (doppelt), −0,1; Nullstelle +0,5
* **e)** K = 1,2 → **α_R ≈ 46°** ✓; K = 1,33 → α_R < 45°, Regelfaktor 0,2

---

## F17 (08.03.2017): instabile Strecke, vollständiges Nyquist

**Lösung:** K = 2, T = 10 s, ω₀ = 8 s⁻¹, D = 0,5, T_t = 0; **stabil** (n = m + p = −1 + 1 = 0).

* Block S: `K/(T*jw - 1) * w_0^2/((jw)^2 + 2*D*w_0*jw + w_0^2) * e^(-T_t*jw)` mit 2 / 10 / 8 / 0,5 / 0
* Block R: aus dem Bode-Diagramm (G₀ minus G_S grafisch), anpassen bis der L-Plot passt.
* **a)** „Kennwerte“: 1 Pol rechts → **vereinfachtes Kriterium nicht anwendbar**
* **d)** Nyquist-Plot, Umläufe zählen, mit „Stabilität“ vergleichen

---

## H16 (12.09.2016): Lead-Lag-Regler, maximale Totzeit für A_R = 2

**Lösung:** G_R = 0,5(1 + 2jω)/(1 + 0,1jω); Ĝ₀ stabil, |Ĝ₀(jω_π)| ≈ 0,2; T_t,max ≈ 0,145 s.

* Block R: `K*(1 + 2*jw)/(1 + 0.1*jw)`; G1: `1.25/((jw)^2 + 0.2*jw + 0.25)`; G2: `3/(jw + 3)`
* **a)** Nur G1 lassen: reale Resonanzspitze im Bode-Plot
* **d)** K so, dass L dem Ĝ₀ der Klausur entspricht; A_R oben ablesen
* **e)** „Kennwerte“ → gewünschte Amplitudenreserve 2 → **T_t für A_R = 2**. Probe: Rückführzweig, Block `e^(-T_t*jw)`.

---

## F16 (09.03.2016): I + PT2, PD-Regler, PDT1-Vorhalt

**Lösung:** D = 0,6, ω₀ = 2,5; G_S = 1,875/((jω)³ + 3(jω)² + 6,25jω); stabil; α_R ≈ 23,5°; λ ≈ 0,4.

* Block S: `K_I*w_0^2/(jw*((jw)^2 + 2*D*w_0*jw + w_0^2))` mit K_I = 0,3, w_0 = 2,5, D = 0,6 (Probe: ω_d = 0,3 s⁻¹ bei R = 1)
* Block R: `K_R*(1 + T_V*jw)` (Werte aus dem G₀ der Klausur)
* **e)** Block `(1 + T_1*jw)/(1 + lambda*T_1*jw)` mit T_1 = 0,2; lambda ändern, bis α_R = 40°.

---

## H15 (07.09.2015): instabiler Pol, Hurwitz, Ortskurve

**Lösung:** G₂ = 0,5/((jω)² + 0,8jω + 1); mit G_R = 1 instabil (10s³ + 7s² + 9,2s − 0,5); mit Regler **stabil**.

* Block G1: `1/(10*jw - 1)`; Block G2: `0.5/((jw)^2 + 0.8*jw + 1)`
* **b)** R = P mit K = 1 → **Routh–Hurwitz** zeigt 10s³ + 7s² + 9,2s − 0,5 → instabil ✓
* G_R aus der Ortskurve: |G_R(0)| = 3, |G_R(j1)| = 3,35, φ_R(1) = 26,6° → `3*(1 + 0.5*jw)` (passt zu allen Tabellenwerten)
* **c)** Tabellenwerte per Tooltip im Bode-Plot (jeweils nur den einen Block im Kreis lassen)
* **d, e)** Nyquist-Plot, Umlauf zählen; „Kennwerte“ zeigt p = 1. Mit G_R: **stabil** ✓

---

## F15 (04.03.2015): System aus der Ortskurve bestimmen

**Lösung:** a₀ = 0, a₁ = 1 s⁻², a₂ = 0,4 s⁻¹, K = 0,5 s⁻³ (I + PT2, ω₀ = 1, D = 0,2).

* Ein Block: `K/((jw)^3 + a_2*(jw)^2 + a_1*jw + a_0)` mit 0,5 / 0,4 / 1 / 0
* Nyquist-Plot mit der Ortskurve der Klausur vergleichen (Schnitt mit der reellen Achse bei ω = 1 s⁻¹), Bode-Plot für a) und b).

---

## Was (noch) fehlt

| Lücke | betrifft | Workaround |
|---|---|---|
| Kein Ablesen von Parametern aus einem Scan des Bode-Diagramms | fast alle a)-Teile | Parameter selbst ablesen, im Simulator vergleichen |
| Kein Feld „Wert bei ω = …“, nur Tooltip | F20 d, H15 c, F26 a | Tooltip |
| Nyquist/Bode zeigen nur **L**, nicht einzelne Blöcke | H15 c, F22 b, H19 a | andere Blöcke vorübergehend entfernen |
| Keine eigene Anzeige „K für gewünschtes A_R“ | F23 c, H20 d | K = K_krit/A_R |
| Zeiger nur auf der Bode-Seite, dort ohne Formeleingabe | F26 a, F24 a | Bode-Seite mit Faktoren oder Simulator-Seite mit Sinusquelle |
| α_R bei mehrfachem Durchtritt (kleines D) anders als die Klausurkonvention | F21 d | auf die Phase −135° achten |
