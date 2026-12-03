'use strict';
// json-doctor — repair common JSON mistakes, then validate. Zero dependencies.

// Strip // and /* */ comments (outside strings).
function stripComments(s) {
  let out = '', i = 0, inStr = false, q = '';
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (inStr) {
      out += c;
      if (c.charCodeAt(0) === 92) { out += n; i += 2; continue; }
      if (c === q) inStr = false;
      i++; continue;
    }
    if (c === '"' || c === "'") { inStr = true; q = c; out += c; i++; continue; }
    if (c === '/' && n === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i += 2; while (i < s.length && !(s[i] === '*' && s[i+1] === '/')) i++; i += 2; continue; }
    out += c; i++;
  }
  return out;
}

// Convert single-quoted strings to double-quoted, escaping inner doubles.
function fixQuotes(s) {
  let out = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === "'") {
      i++; let body = '';
      while (i < s.length) {
        const d = s[i];
        if (d.charCodeAt(0) === 92) { body += d + (s[i+1] ?? ''); i += 2; continue; }
        if (d === "'") { i++; break; }
        if (d === '"') { body += '\\"'; i++; continue; }
        body += d; i++;
      }
      out += '"' + body + '"';
      continue;
    }
    out += c; i++;
  }
  return out;
}

// Quote bare object keys: { a: 1 } -> { "a": 1 }
function quoteKeys(s) {
  return s.replace(/([{,]\s*)([A-Za-z_$][A-Za-z0-9_$]*)(\s*:)/g, '$1"$2"$3');
}

// Remove trailing commas before } or ]
function stripTrailingCommas(s) {
  return s.replace(/,(\s*[}\]])/g, '$1');
}

// Replace bare NaN/Infinity/undefined with null
function fixLiterals(s) {
  return s.replace(/\b(NaN|Infinity|-Infinity|undefined)\b/g, 'null');
}

function diagnose(text) {
  const issues = [];
  if (/\/\/|\/\*/.test(text)) issues.push('comments');
  if (/'/.test(text)) issues.push('single-quotes');
  if (/[{,]\s*[A-Za-z_$][A-Za-z0-9_$]*\s*:/.test(text)) issues.push('unquoted-keys');
  if (/,\s*[}\]]/.test(text)) issues.push('trailing-commas');
  if (/\b(NaN|Infinity|undefined)\b/.test(text)) issues.push('invalid-literals');
  return issues;
}

function fix(text) {
  let s = text;
  s = stripComments(s);
  s = fixQuotes(s);
  s = quoteKeys(s);
  s = stripTrailingCommas(s);
  s = fixLiterals(s);
  return s;
}

// Returns { ok, value?, fixed?, issues, error? }
function doctor(text) {
  const issues = diagnose(text);
  try { return { ok: true, value: JSON.parse(text), issues }; } catch (e) {}
  const fixedText = fix(text);
  try {
    const value = JSON.parse(fixedText);
    return { ok: true, value, fixed: fixedText, issues, wasBroken: true };
  } catch (e) {
    return { ok: false, issues, error: e.message, attempted: fixedText };
  }
}

module.exports = { doctor, fix, diagnose };
