/** Reads the rows of one table from a mysqldump file. Text only: nothing in the file is executed. */
export function readTable(sql, table) {
  const create = sql.match(new RegExp('CREATE TABLE `' + table + '` \\(([\\s\\S]*?)\\n\\)'))
  if (!create) return []
  const cols = [...create[1].matchAll(/^\s+`([^`]+)`/gm)].map((m) => m[1])
  const out = []
  const start = new RegExp('INSERT INTO `' + table + '`(?: \\([^)]*\\))? VALUES', 'g')
  const escapes = { n: '\n', r: '\r', t: '\t', 0: '' }
  while (start.exec(sql)) {
    let i = start.lastIndex, row = null
    for (;;) {
      const c = sql[i]
      if (c === undefined || (c === ';' && !row)) break
      if (!row) { if (c === '(') row = []; i++; continue }
      if (c === ')') { out.push(Object.fromEntries(cols.map((k, n) => [k, row[n]]))); row = null; i++; continue }
      if (c === ',' || /\s/.test(c)) { i++; continue }
      if (c === "'") {
        let s = ''; i++
        for (;;) {
          if (sql[i] === '\\') { s += escapes[sql[i + 1]] ?? sql[i + 1]; i += 2 }
          else if (sql[i] === "'" && sql[i + 1] === "'") { s += "'"; i += 2 }
          else if (sql[i] === "'" || sql[i] === undefined) { i++; break }
          else s += sql[i++]
        }
        row.push(s)
      } else {
        const j = i; while (!',)'.includes(sql[i])) i++
        const v = sql.slice(j, i).trim(); row.push(v === 'NULL' ? null : v)
      }
    }
    start.lastIndex = i
  }
  return out
}
