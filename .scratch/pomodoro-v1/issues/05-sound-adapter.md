# Sound adapter and audio unlock

Status: ready-for-agent
Type: task
Blocked by: 01, 03

Web Audio synthesis of the sounds chosen in 01 (port from the prototype branch), with per-play gain from the domain's Escalation volume. Detect a locked AudioContext (Firefox autoplay policy) and show the bar "Kliknij, aby włączyć dźwięk" until unlocked. Scheduling uses wall-clock deadlines with a ticking loop that tolerates background throttling.
