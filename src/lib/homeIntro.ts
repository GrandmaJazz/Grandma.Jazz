// This state belongs to the current document, never to browser storage. A new
// visit/reload always starts at the records; client navigation keeps playback.
let completed = false;
// Completing the music choice begins the transition; revealing the page ends it.
let revealed = false;

export const hasCompletedHomeIntro = () => completed;
export const completeHomeIntro = () => { completed = true; };
export const restartHomeIntro = () => { completed = false; revealed = false; };
export const hasRevealedHomeIntro = () => revealed;
export const setHomeIntroRevealed = (value: boolean) => { revealed = value; };
