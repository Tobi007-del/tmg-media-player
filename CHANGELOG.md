# tmg-media-player

## 1.0.14

### Patch Changes

- Fixed poster auto-capture and main color extraction stalling when seeking before the preview video has loaded data, and prevented `syncWithMedia` from writing `"undefined"` to CSS variables when no color is detected
- Fixed voice path router leaving stale links on screen after navigating into an empty object branch

## 1.0.13

### Patch Changes

- Blacklisted `settings.persist.adapter` from persisted config by default so restoring a saved session never overwrites a custom storage adapter or clears saved state
- Fixed keyboard, slider, and gesture interactions leaving undo/history transactions open after window blur, listener teardown, or single wheel ticks
- Fixed playlist shuffle reusing a single random index and ensured shuffling always changes the order on playlists with 2 or more items

## 1.0.12

### Patch Changes

- Fixed video object-fit bounds and scrub thumbnails not matching the video's aspect ratio after dimensions load or change
- Improved timeline preview canvas syncing to paint on decoded frames and repaint thumbnails on resize or object-fit changes
- Fixed frame capture stalling when the internal preview element is already mid-seek
- Fixed submenu keyboard focus and arrow navigation so hidden or disabled action buttons are properly skipped
- Fixed persistence settings (`throttle` and `strict`) being reset to defaults on reload instead of keeping their hydrated values
- Reduced redundant UI, control, and settings menu re-renders by deduplicating multi-path reactive updates per tick

## 1.0.11

### Patch Changes

- Fixed voice router notification pulse styling and stylesheet load order so player notification overrides apply reliably
- Reset the preview media element after clearing its source to prevent stale frames from lingering
- Removed the deprecated `cloneOnDetach` config option

## 1.0.10

### Patch Changes

- Fixed auto-captured poster frames rendering black when preview max time is set to `0`
- Prevented `@t007/toast` from being bundled twice in global builds and guarded toast menu option initialization

## 1.0.9

### Patch Changes

- Improved user-gesture error detection so real playback and mode errors are reported accurately instead of prompting for a user gesture
- Added automatic fallback to native Picture-in-Picture when floating Picture-in-Picture fails with a non-gesture error on video
- Reduced redundant console error logging when autoplay is blocked by browser gesture policies
- Added a quick mic mute action on the microphone permission revoked notice to mute and keep voice mode ready without blocking
- Skipped the control panel drag-and-drop tutorial toast when the control panel title is unavailable

## 1.0.8

### Patch Changes

- Fixed captions resize rerendering and range slider resize throttle collisions across multiple instances
- Made range input previews snap to `step`, fixed scrub cancellation on synced sliders, and hid default mark tooltips on decorative ticks
- Refactored `settings.temporal.console` to `settings.temporal.consoles` (`main` and `ai`) with remembered open state and AI console gated on active voice/AI mode
- Gated Voice AI speech (`talk`) when AI mode is inactive and simplified registry ordering (`registerBefore`/`registerAfter`)

## 1.0.7

### Patch Changes

- Bug fixes and feature stabilizations

## 1.0.6

### Patch Changes

- README pics and bug fixes

## 1.0.5

### Patch Changes

- Forms reset feature

## 1.0.4

### Patch Changes

- Caption menu style fixes

## 1.0.3

### Patch Changes

- Captions bug fixes

## 1.0.2

### Patch Changes

- Poster & timing bug fixes

## 1.0.1

### Patch Changes

- directory restructuring and licensing standardization

## 1.0.0

### Major Changes

- Official v1.0.0 stable release: Feature-rich Web media player architecture, updated to sia-reactor v1.0.0 and @t007 ecosystem v1.0.0.

## 0.0.91

### Patch Changes

- Notifiers variable fix

## 0.0.90

### Patch Changes

- Bug fixes

## 0.0.89

### Patch Changes

- Captions and orientation menu fix

## 0.0.88

### Patch Changes

- AI bug fixes

## 0.0.87

### Patch Changes

- AI bug fixes

## 0.0.86

### Patch Changes

- Captions bug fixes

## 0.0.85

### Patch Changes

- Deps update and AI bug fixes

## 0.0.84

### Patch Changes

- Bug fixes

## 0.0.83

### Patch Changes

- AI Integration refinements

## 0.0.82

### Patch Changes

- Slight bug fix

## 0.0.81

### Patch Changes

- Actions showing links on voice toast

## 0.0.80

### Patch Changes

- Bug fixes and AI control

## 0.0.79

### Patch Changes

- Bug fix on destroy for alien techs

## 0.0.78

### Patch Changes

- Deps update

## 0.0.77

### Patch Changes

- Bug fixes

## 0.0.76

### Patch Changes

- Dynamic colors update on non natives

## 0.0.75

### Patch Changes

- Timeline tx bug fix

## 0.0.74

### Patch Changes

- Bug fixes

## 0.0.73

### Patch Changes

- Playlist sore resolution support

## 0.0.72

### Patch Changes

- Bug fixes

## 0.0.71

### Patch Changes

- Blacklisted ids from voice paths

## 0.0.70

### Patch Changes

- Adding playlist to logic root

## 0.0.69

### Patch Changes

- Playlist reorder diff

## 0.0.68

### Patch Changes

- Undo playlist nd project-wide bug fixes

## 0.0.67

### Patch Changes

- Infinite loop bug fixes

## 0.0.66

### Patch Changes

- Light mode refresh nd bug fixes

## 0.0.65

### Patch Changes

- Live logic fixes

## 0.0.64

### Patch Changes

- Time start respect live

## 0.0.63

### Patch Changes

- Bug fixes on live logic

## 0.0.62

### Patch Changes

- Voice bug fixes

## 0.0.61

### Patch Changes

- UI enhancements

## 0.0.60

### Patch Changes

- Fixed menu anchor btn force focus

## 0.0.59

### Patch Changes

- Settings menu keys bug fixes

## 0.0.58

### Patch Changes

- Deps update

## 0.0.57

### Patch Changes

- Bug fixes

## 0.0.56

### Patch Changes

- Bug fixes

## 0.0.55

### Patch Changes

- Minor bug fixes

## 0.0.54

### Patch Changes

- CSS liveness where needed

## 0.0.53

### Patch Changes

- UI fixes

## 0.0.52

### Patch Changes

- Bug fixes nd short swipt actions

## 0.0.51

### Patch Changes

- Bug fixes

## 0.0.50

### Patch Changes

- UI Optimizations

## 0.0.49

### Patch Changes

- Used font variant numeric

## 0.0.48

### Patch Changes

- Removed unused dependencies

## 0.0.47

### Patch Changes

- Code optimizations

## 0.0.46

### Patch Changes

- Dialog always show cursor

## 0.0.45

### Patch Changes

- Ad bug fixes nd Vimeo metadata Override

## 0.0.44

### Patch Changes

- Keys modifiers fix

## 0.0.43

### Patch Changes

- Locked screen fix

## 0.0.42

### Patch Changes

- Color extraction conditional

## 0.0.41

### Patch Changes

- Derived video color better

## 0.0.40

### Patch Changes

- Frame promise fix for autogeneration canvases

## 0.0.39

### Patch Changes

- Deps update nd keys modifiers wit other fixes

## 0.0.38

### Patch Changes

- Bug fixes nd dev updates

## 0.0.37

### Patch Changes

- Bug fixes on intent text visible

## 0.0.36

### Patch Changes

- captions bug fixes

## 0.0.35

### Patch Changes

- Bug fixes nd poster stability

## 0.0.34

### Patch Changes

- Bug fixes

## 0.0.33

### Patch Changes

- Light state disabled play state bug fi

## 0.0.32

### Patch Changes

- Bug fixes nd light mode advancements

## 0.0.31

### Patch Changes

- Deps update nd bug fixes

## 0.0.30

### Patch Changes

- Deps update nd bug fixes

## 0.0.29

### Patch Changes

- Deps update nd captions fix

## 0.0.28

### Patch Changes

- Bug fixes nd deps updates

## 0.0.27

### Patch Changes

- Voice UX boost and bug fixes

## 0.0.26

### Patch Changes

- Styling updates nd bug fixes

## 0.0.25

### Patch Changes

- Ads feature init and bug fixes with repo wide optimizations

## 0.0.24

### Patch Changes

- Youtube ended accuracy

## 0.0.23

### Patch Changes

- YT live accuracy

## 0.0.22

### Patch Changes

- Bug fixes and optimizations

## 0.0.21

### Patch Changes

- Voice matching levenshteing blobs over chunks

## 0.0.20

### Patch Changes

- Next video toast smarter

## 0.0.19

### Patch Changes

- Bug fixes nd stability

## 0.0.18

### Patch Changes

- Poster visibility and other bug fixes

## 0.0.17

### Patch Changes

- Slight fixes nd selective interactive markers

## 0.0.16

### Patch Changes

- Bug fixes and Performance optimzations

## 0.0.15

### Patch Changes

- Better fullscreen orienation handling

## 0.0.14

### Patch Changes

- Locked screen inset and bug fixes

## 0.0.13

### Patch Changes

- Bug fixes

## 0.0.12

### Patch Changes

- Playlist next video toast preview fix and Smart playlist sort

## 0.0.11

### Patch Changes

- Bug fixes and features stability

## 0.0.10

### Patch Changes

- Volume Audio Context Bug fixes

## 0.0.9

### Patch Changes

- Package updates

## 0.0.8

### Patch Changes

- Slight improvements

## 0.0.7

### Patch Changes

- Bug fixes

## 0.0.6

### Patch Changes

- Bug fixes

## 0.0.5

### Patch Changes

- Bug fixes

## 0.0.4

### Patch Changes

- Dev bug fixes

## 0.0.3

### Patch Changes

- Files Ready

## 0.0.2

### Patch Changes

- The New World. Initial launch, all features engaged.
