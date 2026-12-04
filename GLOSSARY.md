# Pomodoro Timer

A Pomodoro timer whose distinguishing feature is the ability to postpone a Break without losing track of it, even when the user is away from the screen.

## Language

### Time blocks

**Pomodoro**:
One block of focused work of a configured length.
_Avoid_: cycle, session, work interval

**Short Break**:
The Break that follows a Pomodoro which does not complete a Series.
_Avoid_: pause

**Long Break**:
The Break that follows the Pomodoro which completes a Series.

**Break**:
Either a Short Break or a Long Break.

**Series**:
A run of a configured number of completed Pomodoros, ended by a Long Break. A Skipped Break is not carried over into the next Series.
_Avoid_: cycle, set, round

### Prompts and responses

**Break Prompt**:
The request to start a Break, shown when a Pomodoro ends and kept visible until the user starts the Break, Snoozes it or Skips it.
_Avoid_: notification, popup, alert

**Signal**:
The sound (optionally with a system notification) that announces a Break Prompt and repeats at an interval while it gets no response.
_Avoid_: alarm, ring, beep

**Return Prompt**:
The request to start the next Pomodoro, shown when a Break ends; its sound repeats at the Signal interval until the next Pomodoro starts or the Prompt is Snoozed, without Escalation.
_Avoid_: work notification

**Snooze**:
A deliberate postponement of a Break (or of the return to work) by a chosen duration, after which the Break Prompt (or the Return Prompt) returns.
_Avoid_: delay, postpone, defer

**Break Debt**:
The time elapsed since the Pomodoro ended without its Break being started, across all Snoozes and Missed Prompts.
_Avoid_: snoozed time, overtime

**Skip**:
A deliberate decision to give up the current Break and start the next Pomodoro.

**Missed Prompt**:
A Signal that got no response before the next one was due.
_Avoid_: ignored notification, timeout

**Escalation**:
The rising loudness of each Signal that follows a Missed Prompt; a Snooze resets it.
