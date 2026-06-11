const fs = require('fs');
const path = require('path');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        file = path.join(dir, file);
        const stat = fs.statSync(file);
        if (stat && stat.isDirectory()) {
            results = results.concat(walk(file));
        } else {
            if (file.endsWith('.tsx') || file.endsWith('.ts')) {
                results.push(file);
            }
        }
    });
    return results;
}

const dirs = [
    '/home/findme/WebstormProjects/shopos/src/components',
    '/home/findme/WebstormProjects/shopos/src/app',
];

dirs.forEach(dir => {
    const files = walk(dir);
    files.forEach(file => {
        let content = fs.readFileSync(file, 'utf8');
        // Match bg-white with word boundaries but NOT followed by an alphanumeric character or slash
        // example: "bg-white " or "bg-white\"" or "hover:bg-white "
        // Replace with bg-surface or hover:bg-surface
        let updated = content.replace(/(?<![\w\-])(bg-white)(?![\w/\-])/g, 'bg-surface');
        if (updated !== content) {
            fs.writeFileSync(file, updated);
            console.log(`Updated: ${file}`);
        }
    });
});
