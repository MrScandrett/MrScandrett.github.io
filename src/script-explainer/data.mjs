import { spreadsheetChange } from './spreadsheet.mjs';
const money = cents => (cents / 100).toFixed(2);

// Data Lab supplies a snapshot of the current template and rendered results.
export function dataHints(source, {model,data,live,output,answer,feedback}) {
    const tokens = source.match(/--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:''|[^'])*(?:'|$)|"(?:""|[^"])*(?:"|$)|\b(?:ORDER BY|GROUP BY|INNER JOIN|EXPLAIN ANALYZE|ALTER TABLE|ADD COLUMN)\b|>=|\w+|\s+|./g) || [];
    const [id,item,q,p,v,k] = data[0];
    const [field,count,rate,total] = model.fields;
    const example = item+' → '+q+' × $'+money(p)+' = $'+money(v);
    const link = model.group+'_id';
    const pair = item+' → '+link+' '+k+' → '+model.names[k-1];
    const condition = source.match(/(\w+) (>=|<|>) (\d+)/);
    const group = source.includes('GROUP BY');
    const range = source.match(/([CDE])(\d):[CDE](\d)/);
    const result = range && live ? source+' → '+answer : '';
    const notes = {
      SELECT:['Chooses the columns or calculations to display.',source.split(/\sFROM/)[0]],
      FROM:['Names the table that supplies the rows.','FROM '+model.table+' → '+data.length+' records'],
      WHERE:['Tests each row before grouping. Only matches remain.',condition ? condition[0]+' → '+data.filter(r=>condition[2]==='<'?r[2]<+condition[3]:condition[2]==='>'?r[2]>+condition[3]:r[2]>=+condition[3]).length+' of 6 rows' : 'qty < 5 keeps 4 and drops 5.'],
      'INNER JOIN':['Keeps pairs with matching keys in both tables.',pair],
      USING:['Matches the identically named key on both sides.',pair],
      'GROUP BY':['Collects matching rows into one result per group.',group ? feedback+' → '+(output.length)+' groups' : 'Two orders from Web → one Web total'],
      'ORDER BY':['Sorts the output. Later fields break ties.',group?'Highest total first, then name for ties.':'qty, id → lowest quantity first, then lowest ID.'],
      DESC:['Reverses the default ascending order for this field.','$90, $50, $20'],
      AS:source.includes('VIEW')?['Starts the query that defines the view.','low_stock → rows with qty < 5']:['Gives the calculation a readable column name.',example+' → '+total],
      SUM:[group?'Adds the products separately for each group.':'Adds the numbers in the input.',result || (live ? feedback+' → '+output[0]?.[0] : '4 + 12 + 3 + 5 + 9 + 6 = 39')],
      COUNT:['Counts matching records once each.',live ? feedback : '4 motors and 12 wheels → 2 records'],
      MIN:['Finds the smallest value.',result || 'MIN(C2:C7) → 3 sensors limit the kits.'],
      MAX:['Finds the largest value.',result],
      AVERAGE:['Divides the sum by the number of numeric cells.',result],
      ':':['Includes both endpoints and every cell between them.',range && range[0]+' → '+(+range[3]-range[2]+1)+' cells'],
      '=':source.startsWith('=')?['Starts a spreadsheet calculation.',result || source+' → '+(range ? (range[1]==='C'?'3':'$96.75'):'$14.00')]:['Sets the processing algorithm for this statement.',source.match(/ALGORITHM=\w+/)?.[0]],

      ';':['Ends this SQL statement.','A following SELECT starts a separate query.'],
      AND:['Requires both tests to pass.','4 is below 5 and above 3.'],
      [model.table]:['The source table for these records.',model.title+' → '+item],
      [model.group+'s']:['The lookup table supplies readable names.',pair],
      [link]:['Connects a record to its related row.',pair],
      name:['The readable label from the joined table.',pair],
      id:['Uniquely identifies one record.',id+' → '+item],
      [field]:['The descriptive field for each record.',field+' → '+item],
      [count]:['The editable number in column C.',item+' → '+q],
      [rate]:['The dollar rate for one unit.',item+' → $'+money(p)],
      [total]:['The calculated dollar amount.',example],
      EXPLAIN:['Shows the proposed execution plan.','EXPLAIN SELECT * FROM inventory'],
      'EXPLAIN ANALYZE':['Runs the query to compare estimates with observed work.','Estimated 5 rows → actual 2 rows'],
      filesort:['An extra sort when the chosen access path does not deliver ordered rows.','12, 4, 3 → 3, 4, 12'],
      CREATE:['Defines a new database object.','Here it creates the low_stock view.'],
      VIEW:['Stores a named query for reuse.','SELECT * FROM low_stock'],
      low_stock:['Names the saved query.','Only rows with qty < 5 qualify.'],
      ALGORITHM:['Requests a specific processing method.',source.match(/ALGORITHM=\w+/)?.[0]],
      MERGE:['Combines the view and outer query when possible.','qty < 5 AND qty > 3 → 4'],
      TEMPTABLE:['Builds a temporary result for the view.','Collect low stock first, then test qty > 3.'],
      'ALTER TABLE':['Changes an existing table definition.','inventory gains a storage location field.'],
      'ADD COLUMN':['Introduces another field for each record.','bin_code → A12'],
      bin_code:['Names the new storage location field.','Motor → A12'],
      VARCHAR:['Stores variable-length text.','VARCHAR(12) accepts up to 12 characters.'],
      INSTANT:['Requests a metadata-only change where supported.','The new field appears without rewriting every row.'],
      INPLACE:['Requests a change without a separate SQL-layer copy.','Adding an index can still require reading every row.'],
      COPY:['Builds a replacement table and transfers the records.','Six records → six copied rows']
    };
    const hints = new Map();
    let offset = 0;
    tokens.forEach((word,i) => {
      const start = offset;
      offset += word.length;
      if (!word.trim()) return;
      const before = tokens.slice(0,i).join('');
      const prev = before.trim().split(/\s+/).pop();
      let note = Object.hasOwn(notes,word) ? notes[word] : null;
      if (/^[CDE][2-7]$/.test(word)) {
        const row = data[word[1]-2], col = 'ABCDE'.indexOf(word[0]);
        note = [range ? (before.includes(':')?'Last included cell.':'First included cell.') : 'Reads the '+model.fields[col-1]+' from row '+word[1]+'.',
          row[1]+' · '+word+' → '+(col===2?row[col]:'$'+money(row[col]))];
      }
      if (['<','>','>='].includes(word) || /^\d+$/.test(word)) {
        const op = /^\d/.test(word)?prev:word;
        const n = Number(/^\d/.test(word)?word:tokens.slice(i+1).find(t=>t.trim()));
        if (!Number.isFinite(n) || !['<','>','>=','('].includes(op)) return;
        note = op==='('?notes.VARCHAR:[op==='>='?'Includes the boundary and larger values.':op==='<'?'Only smaller values pass.':'Only larger values pass.',
          [n-1,n,n+1].filter(x=>x>=0).map(x=>x+((op==='<'?x<n:op==='>'?x>n:x>=n)?' ✓':' ✗')).join('   ')];
      }
      if (word==='SUM' && source==='SUM') note=['Adds values within each group.','Two sales of $4 and $6 → $10'];
      if (word==='SUM' && group) note=[notes.SUM[0],output[0] ? output[0][0]+' → $'+output[0][1] : 'No matching records → no groups'];
      if (word==='SELECT' && before.includes(';') && source.includes('low_stock')) note=['Returns just the item names from the saved view.','Only Motor passes both filters.'];
      if (word==='FROM' && before.includes(';') && source.includes('low_stock')) note=['Reads the filtered view instead of the whole table.','low_stock → Motor and Sensor'];
      if ((word==='WHERE' || word==='qty') && before.includes(';') && source.includes('low_stock')) note=['Filters the rows already in low_stock.','Motor 4 passes, Sensor 3 drops out.'];
      if (word==='(' || word===')') {
        const call = word==='('?before.match(/\w+$/)?.[0]+source.slice(start).split(')')[0]+')':before.match(/\w+\([^()]*$/)?.[0]+')';
        note = [word==='('?'Starts the input list.':'Closes the input list.',call];
      }
      if (word===',') note = [before.includes('ORDER BY')?'Adds a tie-breaker.':before.includes('GROUP BY')?'Adds another grouping field.':before.includes('ALTER TABLE')?'Separates the change from the algorithm option.':'Separates result columns.',prev+', '+tokens.slice(i+1).find(t=>t.trim())];
      if (before.endsWith('ORDER BY ') && group) note=['Sorts by the group total calculated above.',total+' DESC → largest first'];
      if (before.endsWith('WHERE ') && !before.includes(';')) note=['This field decides which records survive the filter.',notes.WHERE[1]];
      let change;
      if (word === '*') {
        if (/COUNT\s*\(\s*$/i.test(before) && /^\s*\)/.test(source.slice(offset))) {
          note = ['Counts every matching row, including rows with missing fields.', live ? feedback : 'Four motors and twelve wheels occupy two rows. COUNT(*) returns 2.'];
          change = 'Example · SUM(qty) adds the pieces instead. 4 + 12 = 16.';
        } else if (/SELECT\s+$/i.test(before)) {
          note = ['Requests every column from the source.', 'Each matching record keeps all its fields.'];
          change = 'SELECT item keeps just the names. The row count stays the same.';
        } else if (/\w\s*$/.test(before) && /^\s*\w/.test(source.slice(offset))) {
          note = ['Multiplies the count by the unit rate for this row.',example];
          change = item+' · '+(q+1)+' × $'+money(p)+' = $'+money(v+p);
        }
      }
      if (!note) return;
      if (before.includes(';') && source.includes('low_stock') && ['WHERE','qty','>','3'].includes(word))
        change = 'Use qty >= 3 and Sensor joins Motor in the result.';
      if (word==='COUNT') change = 'Example · COUNT(*) counts two rows. SUM(qty) counts 4 + 12 = 16 pieces.';
      if (word==='DESC') change = 'ASC puts the smallest total first.';
      if (word==='SUM' && !range && !group) change = 'Example · SUM adds 4 and 12 to get 16. COUNT(*) returns 2 rows.';
      if (word==='SELECT' && !before.includes(';') && source.includes('SELECT *'))
        change = 'SELECT item keeps only the names of the matching records.';
      if (range) change = spreadsheetChange(source,data);
      if (condition && !before.includes(';') && ['WHERE',condition[1],condition[2],condition[3]].includes(word)) {
        const next = Number(condition[3])+1;
        const pass = data.filter(r => condition[2]==='<' ? r[2]<next : condition[2]==='>' ? r[2]>next : r[2]>=next);
        change = 'Example · '+condition[1]+' '+condition[2]+' '+next+' alone keeps '+pass.length+' of '+data.length+' rows.';
      }
      if (group && ['SUM','GROUP BY','ORDER BY',total].includes(word))
        change = 'Without grouping, SUM produces one total across all matching rows. With no matches it returns NULL.';
      hints.set(start,{word,note,change});
    });
    return hints;
}
