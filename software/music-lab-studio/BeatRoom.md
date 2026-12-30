# Beat Room
Open the Beat starter and choose Track → Beat Room. Studio selects the current drum track or the first drum track. Without drums it uses the selected instrument. Preview stops the main transport and plays the pattern through the track at song tempo.

Choose an example or Empty. Click a pad to audition its sound. Click cells to toggle hits. Shift-click to select a hit without changing it. Velocity zero removes a hit. Gate sets note length as a percent of a sixteenth. Shift moves the selected hit by up to a quarter of a step. Swing delays alternate sixteenths up to triplet timing. Shift left and right rotate the selected row. Undo edit restores the last grid edit.

Save loop stores a named pattern in ~/Library/Application Support/Music Lab Studio/Beat Loops. Save before closing to reuse your grid. Insert MIDI adds a new four-quarter clip at the playhead and advances by four beats regardless of meter. An existing clip can overlap it. Command-Z in the timeline undoes insertion. The MIDI clip travels with the song. Preset files stay on the Mac.

Select an ordinary MIDI clip and open Track for whole-clip velocity scaling, octave shifts and sixteenth quantization. Notes that would extend beyond the clip retain their timing. Scored clips are protected. Preview uses a UI timer. Use timeline playback for final timing.

From software/music-lab-studio run c++ -std=c++20 tests/beat-pattern.cpp -o /tmp/beat-pattern && /tmp/beat-pattern to test pattern timing.
