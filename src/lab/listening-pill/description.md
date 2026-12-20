Recently, I have had to tinker a lot with voice-based UIs. I came up with this simple component to allow both hold-to-speak and tap-to-speak at the same time.

In a real project, I faced two issues:

1. It was not visually clear when the app was listening to the user.
2. Other buttons in the dock (e.g. the "add" button in this demo) were disabled when the user was speaking.

This component was designed to solve both issues. The middle pill grows when the user is being recorded, and it simultaneously hides the other action button under it.
