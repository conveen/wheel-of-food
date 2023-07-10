/* eslint-env node */
require("@rushstack/eslint-patch/modern-module-resolution");

module.exports = {
    root: true,
    extends: ["eslint:recommended"],
    overrides: [
        {
            files: ["*.ts"],
            rules: {
                // Allow underscore parameters (args) to be unused
                "@typescript-eslint/no-unused-vars": [
                    "error",
                    {
                        argsIgnorePattern: "_+[^\\s]*",
                    },
                ],
            },
        },
    ],
};
