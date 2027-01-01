const fs = require("fs");
const path = require("path");

const root = path.join("src", "features");
const importLine = 'import getErrorMessage from "../../api/getErrorMessage";';

// يطابق error أو err أو e، مع ?. أو بدونها
const pattern = /\b(\w+)(?:\?\.|\.)response\?\.data\?\.error\?\.message\s*\|\|\s*\1(?:\?\.|\.)message/g;

for (const name of fs.readdirSync(root, { recursive: true })) {
    if (!/slice\.(js|jsx|ts|tsx)$/i.test(name)) continue;

    const file = path.join(root, name);
    const code = fs.readFileSync(file, "utf8");

    let updated = code.replace(
        pattern,
        (_, e) => `getErrorMessage(${e}) || ${e}.message || "حدث خطأ"`
    );
    if (updated === code) continue;

    if (!/import\s+getErrorMessage\s/.test(updated)) {
        updated = importLine + "\n" + updated;
    }

    fs.writeFileSync(file, updated, "utf8");
    console.log("تم تعديل:", file);
}