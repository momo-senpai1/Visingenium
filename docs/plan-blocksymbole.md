# Plan: Symbol (Sprungantwort-Bildchen) neben jedem Regler- und Streckenblock

## Ziel

Wie im Wirkungsplan nach DIN 19226 soll jeder Block ein kleines Bild seiner **Sprungantwort** tragen: P = Sprung auf eine waagerechte Linie, I = Rampe, PT1 = e-Funktion, Begrenzung = Kennlinie mit Sättigung usw. So sieht man sofort, was ein Block tut, ohne die Formel zu lesen. Vorlage: Drehzahlregelkreis mit P- und I-Zweig, Strombegrenzung, PT1-Stromregelkreis und I-Glied für die Trägheit.

## Wo die Symbole erscheinen

| Ort | Datei | Heute | Neu |
|---|---|---|---|
| Blockschaltbild Regelkreis | `src/pages/control/ControlLoopPage.tsx` (`LoopDiagram`, ca. Z. 587) | Kasten mit Name + Typtext („PT2“) | Name oben, Symbol in der Mitte, Typtext klein unten; Parallelzweig und lokale Rückführung mit Mini-Symbol |
| Block-Editor (linke Spalte) | `src/components/control/SpecEditor.tsx` | Auswahlliste + Formel | Symbol links neben der Auswahlliste, ändert sich live mit Typ und Parametern |
| Simulator-Fläche | `src/components/control/SimCanvas.tsx` (`tf`-, `gain`-, `sat`-Knoten) | LaTeX-Formel im Kasten | Umschalter „Formel / Symbol“; Begrenzung (`sat`) hat schon eine Kennlinie, die bleibt |
| Block-Palette im Simulator | `src/store/controlSimStore.ts` | nur Text | Symbol vor jedem Eintrag |

## Die Symbole

Ein gemeinsames Bauteil `BlockGlyph` (neue Datei `src/components/control/BlockGlyph.tsx`): SVG 40 × 28, Achsen als feine Linien, Kurve in Akzentfarbe, `aria-hidden` (der Typ steht als Text daneben).

| Blocktyp | Symbol (Sprungantwort) |
|---|---|
| P | Sprung auf eine waagerechte Linie |
| I | Rampe aus dem Ursprung |
| D (gefiltert) | Nadelimpuls, der abklingt |
| PI | Sprung, danach Rampe |
| PD / PD ideal | Spitze, die auf ein Plateau abfällt |
| PID | Spitze, Abfall, dann Rampe |
| PT1 | e-Funktion 1 − e^(−t/T) |
| PT2 | D < 1: gedämpfte Schwingung mit Überschwingen; D ≥ 1: S-Kurve |
| PTn | S-Kurve (Wendetangente) |
| IT1 | Rampe mit weichem Anfang |
| PTt / Totzeit | waagerechtes Stück, dann PT1 bzw. Sprung |
| Lead / Lag | Sprung auf einen Startwert, dann e-Funktion zum Endwert (α bestimmt die Richtung) |
| Allpass | Kurve geht erst nach unten, dann nach oben |
| Begrenzung (Simulator `sat`) | Kennlinie: schräge Linie mit waagerechten Enden (wie im Bild) |
| Verstärkung (Simulator `gain`) | Dreieck (bleibt) |
| Summierer | Kreis mit Vorzeichen (bleibt) |

### Formel- und Zähler/Nenner-Blöcke

Für `expr` und `custom` gibt es kein festes Bild. Das Symbol wird aus der **echten Sprungantwort** gerechnet: `stepResponse(blockTF(spec), tEnd, 60)` aus `src/engine/control/poly.ts`, auf die Kastengröße skaliert und als Polylinie gezeichnet. So zeigt zum Beispiel die H25-Strecke automatisch den Allpass-Knick nach unten und das PT2-Überschwingen.
- `tEnd` aus den Polen: etwa 5 × die langsamste Zeitkonstante (wie schon in `ControlLoopPage`).
- Instabile oder integrierende Blöcke: Kurve auf das Fenster begrenzen, damit sie nicht aus dem Kasten läuft.
- Nur bei Änderung neu rechnen (`useMemo` über `expr` und `vars`); 60 Punkte reichen.

**Option:** Diese gerechnete Variante auch für die festen Typen nutzen. Vorteil: Das Bild passt immer zu den Parametern (PT2 mit D = 0,2 schwingt sichtbar stärker). Nachteil: Es ist kein festes Lehrbuch-Normbild mehr. Vorschlag: Normbilder als Standard, gerechnete Kurve per Umschalter.

## Bezug zum Bild (Drehzahlregelkreis)

Neues Beispiel auf der **Simulator-Seite** (dort gibt es Begrenzung und Störgröße):
Sollwert → Summierer → [P-Zweig ∥ I-Zweig] → Summierer → **Begrenzung** → **PT1** (T₁ Stromregelkreis) → Summierer mit **Lastmoment** (−) → **I** (Trägheit) → Drehzahl; Rückführung negativ.
Auf der Regelkreis-Seite geht es ohne Begrenzung: Block 1 = P mit Parallelzweig I (oder direkt PI), Block 2 = PT1, Block 3 = I.

## Schritte

1. `BlockGlyph.tsx` mit allen festen Symbolen und der gerechneten Variante; Vitest-Test, dass jeder `BlockKind` ein Symbol liefert und die gerechnete Kurve im Kasten bleibt.
2. `LoopDiagram`: Kasten etwas höher (44 → 56 px), Symbol einbauen; Parallel- und Lokal-Kästchen mit Mini-Symbol.
3. `SpecEditor`: Symbol neben der Typ-Auswahl.
4. `SimCanvas` und Palette: Symbol, Umschalter Formel/Symbol.
5. Beispiel „Drehzahlregelkreis mit Strombegrenzung“ im Simulator.
6. Deutsche Texte in `src/i18n/de.ts`; Browser-Check hell und dunkel; PDF/PNG-Export des Blockschaltbilds prüfen.

## Offene Fragen

- Normbild (fest) oder echte Sprungantwort als Standard?
- Symbol **im** Kasten (wie im Bild) oder **daneben** als kleines Icon?
- Soll die Regelkreis-Seite auch eine **Begrenzung** bekommen? Dann ist sie nicht mehr linear: Pole, Bode und Nyquist gelten nur noch für den unbegrenzten Fall (wie im Simulator „linearisiert“).
