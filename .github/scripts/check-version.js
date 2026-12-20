// Checks that a PR into main follows the release convention:
//   1. The PR title starts with "vX.Y.Z: ".
//   2. package.json "version" equals that X.Y.Z.
//   3. X.Y.Z is greater than the version on the base branch.
//
// Inputs (environment): PR_TITLE, BASE_SHA. Run from the repository root.
// No dependencies: runs on the Node that ships with GitHub's runners.

const { execFileSync } = require("child_process");
const fs = require("fs");

const title = process.env.PR_TITLE || "";
const baseSha = process.env.BASE_SHA;

const parse = (v) => v.split(".").map(Number);
const compare = (a, b) => {
    const [x, y] = [parse(a), parse(b)];
    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
    return 0;
};
const bump = (v) => {
    const [major, minor, patch] = parse(v);
    return `${major}.${minor}.${patch + 1}`;
};

const headVersion = JSON.parse(fs.readFileSync("package.json", "utf8")).version;
const baseVersion = JSON.parse(execFileSync("git", ["show", `${baseSha}:package.json`], { encoding: "utf8" })).version;
const suggestion = compare(headVersion, baseVersion) > 0 ? headVersion : bump(baseVersion);

const errors = [];
const match = /^v(\d+\.\d+\.\d+): \S/.exec(title);
if (!match) {
    errors.push(`PR title must start with "v<version>: ", e.g. "v${suggestion}: ${title.replace(/^v?[\d.]+:?\s*/, "") || "Short description"}".`);
} else if (match[1] !== headVersion) {
    errors.push(`PR title says v${match[1]} but package.json says ${headVersion}. Make them match.`);
}
if (!/^\d+\.\d+\.\d+$/.test(headVersion)) {
    errors.push(`package.json version "${headVersion}" is not in X.Y.Z form.`);
} else if (compare(headVersion, baseVersion) <= 0) {
    errors.push(`package.json version must be greater than main's ${baseVersion} (next patch would be ${bump(baseVersion)}).`);
}

if (errors.length) {
    for (const e of errors) console.log(`::error::${e}`);
    console.log(`\nTo fix: rename the PR to "v${suggestion}: <title>" and set "version": "${suggestion}" in package.json.`);
    process.exit(1);
}
console.log(`OK: v${headVersion} (main is at ${baseVersion}).`);
