import ts from 'typescript';
import { readFile } from 'node:fs/promises';
export async function loadTs(path) {
 const url=new URL(path,import.meta.url);
 const source=(await readFile(url,'utf8')).replaceAll('import.meta.url',JSON.stringify(url.href));
 const js=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022}}).outputText;
 return import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
}
