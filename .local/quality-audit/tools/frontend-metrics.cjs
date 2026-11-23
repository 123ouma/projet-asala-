const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = process.cwd();
const ts = require(path.join(root,'frontend/node_modules/typescript'));
function walk(dir) { return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]); }
const production=walk('frontend/src').map(f=>f.replaceAll('\\','/')).filter(f=>/\.tsx?$/.test(f)&&!f.includes('.test.')&&!f.includes('/test/'));
const functions=[];
for(const file of production) {
 const source=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,file.endsWith('x')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
 function visit(node) {
  if((ts.isFunctionDeclaration(node)||ts.isFunctionExpression(node)||ts.isArrowFunction(node)||ts.isMethodDeclaration(node))&&node.body) {
   const start=source.getLineAndCharacterOfPosition(node.getStart(source)).line+1;
   const end=source.getLineAndCharacterOfPosition(node.end-1).line+1;
   let complexity=1;
   function branches(n) {
    if(n!==node && (ts.isFunctionDeclaration(n)||ts.isFunctionExpression(n)||ts.isArrowFunction(n)||ts.isMethodDeclaration(n)))return;
    if(ts.isIfStatement(n)||ts.isForStatement(n)||ts.isForInStatement(n)||ts.isForOfStatement(n)||ts.isWhileStatement(n)||ts.isDoStatement(n)||ts.isCaseClause(n)||ts.isCatchClause(n)||ts.isConditionalExpression(n))complexity++;
    if(ts.isBinaryExpression(n)&&[ts.SyntaxKind.AmpersandAmpersandToken,ts.SyntaxKind.BarBarToken,ts.SyntaxKind.QuestionQuestionToken].includes(n.operatorToken.kind))complexity++;
    ts.forEachChild(n,branches);
   }
   branches(node);
   const name=node.name?.getText(source)||(ts.isVariableDeclaration(node.parent)?node.parent.name.getText(source):'<callback>');
   functions.push({file,name,start,end,physicalLines:end-start+1,syntacticComplexity:complexity});
  }
  ts.forEachChild(node,visit);
 }
 visit(source);
}
fs.writeFileSync('.local/quality-audit/frontend-metrics.json',JSON.stringify({tool:'TypeScript compiler AST '+ts.version,definition:'1 + if/loops/case/catch/ternary/&&/||/??; nested functions excluded; includes JSX short circuits',files:production.length,functions},null,2));
const snapshotFiles=[...walk('src'),...walk('frontend/src'),...walk('scripts'),'pom.xml','frontend/package.json','frontend/package-lock.json','frontend/playwright.config.ts','frontend/vite.config.ts','frontend/tsconfig.json','frontend/tailwind.config.js','frontend/index.html'].filter(f=>fs.statSync(f).isFile());
const snapshot=Object.fromEntries(snapshotFiles.map(f=>[f,crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]));
const baseline='.local/quality-audit/source-hashes-before.json';
if(!fs.existsSync(baseline)) fs.writeFileSync(baseline,JSON.stringify(snapshot,null,2));
else {const before=JSON.parse(fs.readFileSync(baseline)); const changed=Object.keys({...before,...snapshot}).filter(f=>before[f]!==snapshot[f]);fs.writeFileSync('.local/quality-audit/source-integrity.json',JSON.stringify({files:Object.keys(snapshot).length,changed},null,2));}
console.log(JSON.stringify({files:production.length,functions:functions.length,longest:[...functions].sort((a,b)=>b.physicalLines-a.physicalLines).slice(0,8),mostComplex:[...functions].sort((a,b)=>b.syntacticComplexity-a.syntacticComplexity).slice(0,5)},null,2));
