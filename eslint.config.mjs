import { fixupConfigRules, fixupPluginRules } from "@eslint/compat";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import importPlugin from "eslint-plugin-import";
import unusedImports from "eslint-plugin-unused-imports";
import tailwindcss from "eslint-plugin-tailwindcss";
import globals from "globals";
import tsParser from "@typescript-eslint/parser";
import path from "node:path";
import { fileURLToPath } from "node:url";
import js from "@eslint/js";
import { FlatCompat } from "@eslint/eslintrc";
import gatsbyEslintCustomRules from "./gatsby-eslint-custom-rules.mjs";


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({
    baseDirectory: __dirname,
    recommendedConfig: js.configs.recommended,
    allConfig: js.configs.all
});

export default [{
    ignores: [
        "**/lint-staged.config.js",
        "**/loadershim.js",
        "**/jest.config.js",
        "**/jest.resolver.js",
        "**/jest-preprocess.js",
        "public/*",
        // gatsby develop / build が生成する型定義
        "src/gatsby-types.d.ts",
    ],
}, ...fixupConfigRules(compat.extends(
    "eslint:recommended",
    "plugin:react/recommended",
    "plugin:react-hooks/recommended",
    "plugin:@typescript-eslint/eslint-recommended",
    "plugin:@typescript-eslint/recommended",
    "prettier",
)),
...Array.isArray(tailwindcss.configs.recommended) ? tailwindcss.configs.recommended : [tailwindcss.configs.recommended],
{
    plugins: {
        react: fixupPluginRules(react),
        "react-hooks": fixupPluginRules(reactHooks),
        "@typescript-eslint": fixupPluginRules(typescriptEslint),
        import: fixupPluginRules(importPlugin),
        "unused-imports": unusedImports,
        gatsby: gatsbyEslintCustomRules,
    },

    languageOptions: {
        globals: {
            ...globals.browser,
        },
        parser: tsParser,
        ecmaVersion: "latest",
        sourceType: "module",
        parserOptions: {
            ecmaFeatures: {
                jsx: true,
            },
        },
    },

    settings: {
        react: {
            version: "detect",
        },
        tailwindcss: {
            cssConfigPath: "src/styles/global.css",
        },
    },

    rules: {
        eqeqeq: "error",
        "react/jsx-handler-names": ["error", {
            eventHandlerPrefix: "handle",
            eventHandlerPropPrefix: "on",
            checkInlineFunction: true,
            checkLocalVariables: false,
        }],
        "react/prop-types": "off",
        "import/order": ["warn", {
            groups: [
                "builtin",
                "external",
                "internal",
                "parent",
                "sibling",
                "index",
                "object",
                "type",
            ],
            "newlines-between": "always",
            alphabetize: {
                order: "asc",
                caseInsensitive: false,
            },
        }],
        "import/no-unresolved": "off",
        "react/no-array-index-key": "warn",
        "gatsby/limited-exports": "warn",
        "gatsby/no-anonymous-exports": "warn",
    },
}, {
    // tailwindcss の recommended は対象の拡張子が決まっていて、その外ではプラグインを参照できない
    files: ["**/*.{js,jsx,ts,tsx}"],
    rules: {
        // Tailwind に無い自前のクラス。link / label は src/styles/global.css で定義し、
        // それ以外は検索 UI の要素を示すための名前。ここに無い名前は書き間違いとして警告する
        "tailwindcss/no-custom-classname": ["warn", {
            whitelist: [
                "^link$",
                "^label$",
                "^open$",
                "^close$",
                "^popover$",
                "^reset-button$",
                "^search-(root|input|button|icon|result-list|result-item|result-item-snippet)$",
            ],
        }],
    },
}];