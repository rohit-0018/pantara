import nextConfig from "eslint-config-next";

export default [
  { ignores: ["legacy/**", ".next/**", "node_modules/**", "src/ui/bklit/**" /* vendored Bklit UI charts (MIT), kept as upstream ships them */, "src/ui/reactbits/**" /* vendored React Bits backgrounds (MIT + Commons Clause), kept as upstream ships them */] },
  ...nextConfig,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [
        { group: ["**/legacy/**", "../../legacy/**"], message: "src/ never imports legacy/ (GUIDELINES §1)" },
      ] }],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/core/env.ts", "src/core/env-files.ts"],
    rules: {
      "no-restricted-syntax": ["error", {
        selector: "MemberExpression[object.object.name='process'][object.property.name='env']",
        message: "process.env is read only in src/core/env.ts (GUIDELINES §4)",
      }],
    },
  },
];
