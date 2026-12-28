// The lint of the three programs: the mistakes a machine can see for sure, and nothing about taste.
// Prettier owns how the code looks. This owns: a name used that does not exist, a key written twice, a branch that
// can never run, a comparison that is always true, an assignment where a test was meant.
// It runs inside the tests (test/lint.test.js), so it runs on every commit and on GitHub.
//
// The game is classic scripts that share one global scope: a name used in one file is declared in another. The
// lint cannot follow that, so for the game "a name that does not exist" is left to game/CODE-MAP.md and the game
// tests, and the other rules stay on.
const SURE = {
  'no-dupe-keys': 'error',
  'no-dupe-args': 'error',
  'no-dupe-else-if': 'error',
  'no-duplicate-case': 'error',
  'no-dupe-class-members': 'error',
  'no-unreachable': 'error',
  'no-unsafe-negation': 'error',
  'no-unsafe-finally': 'error',
  'no-self-assign': 'error',
  'no-self-compare': 'error',
  'no-compare-neg-zero': 'error',
  'no-cond-assign': ['error', 'except-parens'],
  'no-const-assign': 'error',
  'no-func-assign': 'error',
  'no-import-assign': 'error',
  'no-class-assign': 'error',
  'no-ex-assign': 'error',
  'no-obj-calls': 'error',
  'no-setter-return': 'error',
  'no-sparse-arrays': 'error',
  'no-this-before-super': 'error',
  'no-unexpected-multiline': 'error',
  'no-unused-labels': 'error',
  'no-constant-binary-expression': 'error',
  'no-loss-of-precision': 'error',
  'no-invalid-regexp': 'error',
  'no-empty-character-class': 'error',
  'no-misleading-character-class': 'error',
  'no-async-promise-executor': 'error',
  'no-new-native-nonconstructor': 'error',
  'getter-return': 'error',
  'for-direction': 'error',
  'use-isnan': 'error',
  'valid-typeof': 'error',
  'require-yield': 'error',
  'constructor-super': 'error',
  'no-eval': 'error',
  'no-implied-eval': 'error',
  'no-new-func': 'error',
};
const BROWSER = Object.fromEntries(
  ('window document navigator location history localStorage sessionStorage fetch console setTimeout clearTimeout setInterval clearInterval ' +
    'requestAnimationFrame cancelAnimationFrame URL URLSearchParams Blob File FileReader FormData Headers Request Response AbortController ' +
    'Event CustomEvent KeyboardEvent MouseEvent Element HTMLElement HTMLInputElement HTMLSelectElement HTMLTextAreaElement Node NodeFilter ' +
    'DOMParser MutationObserver ResizeObserver IntersectionObserver getComputedStyle matchMedia alert confirm prompt crypto performance ' +
    'structuredClone queueMicrotask TextEncoder TextDecoder Image ImageData createImageBitmap Audio Worker caches indexedDB atob btoa innerWidth innerHeight scrollTo ' +
    'scrollY scrollX devicePixelRatio CSS Intl globalThis self echarts ExcelJS pdfjsLib DecompressionStream CompressionStream ' +
    'SpeechRecognition webkitSpeechRecognition speechSynthesis SpeechSynthesisUtterance Notification screen visualViewport ' +
    'HTMLCanvasElement HTMLButtonElement HTMLAnchorElement HTMLDetailsElement HTMLDialogElement DOMRect Option process ' +
    'addEventListener removeEventListener dispatchEvent requestIdleCallback cancelIdleCallback FocusEvent InputEvent PointerEvent'
  )
    .split(' ')
    .map(n => [n, 'readonly'])
);

export default [
  { ignores: ['node_modules/**', '**/vendor/**', 'game/unused/**', 'docs/**', 'fixtures/**', 'dist/**'] },
  // The SLAM app and the older app: modules. A name used must exist.
  {
    files: ['app/js/**/*.js', 'js/**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: BROWSER },
    rules: { ...SURE, 'no-undef': 'error' },
  },
  // The SLAM app also keeps no name it does not use: an import left behind makes a file look tied to one it is not.
  { files: ['app/js/**/*.js'], rules: { 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }] } },
  // One file of the older app is also copied into the game, where report() of core/report.js exists. It asks
  // "typeof report" before it calls it.
  { files: ['js/report/core.js'], languageOptions: { globals: { report: 'readonly' } } },
  // The game: classic scripts, one shared scope.
  {
    files: ['game/**/*.js'],
    ignores: ['game/tests/**'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'script' },
    rules: SURE,
  },
];
