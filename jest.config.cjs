const nextJest = require("next/jest");

const createJestConfig = nextJest({
  dir: "./",
});

const loadJestConfig = createJestConfig({
  clearMocks: true,
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/unit/**/*.test.cjs"],
  testTimeout: 30000,
});

module.exports = async () => {
  const config = await loadJestConfig();
  const esmPackages = [
    "htmlparser2",
    "domhandler",
    "domutils",
    "domelementtype",
    "dom-serializer",
    "entities",
  ].join("|");

  // next/jest añade su exclusión de node_modules al resolver la configuración.
  // Se ajusta aquí para que SWC transforme la cadena ESM del sanitizador.
  return {
    ...config,
    transformIgnorePatterns: [
      "[/\\\\]node_modules[/\\\\](?!(?:" + esmPackages + ")[/\\\\])",
      "^.+\\.module\\.(css|sass|scss)$",
    ],
  };
};
