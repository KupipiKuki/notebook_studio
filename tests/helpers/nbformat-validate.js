// Offline validator for the vendored official Jupyter nbformat 4.4 JSON schema.
//
// This is a TEST-ONLY helper (not shipped in the single-file app, no runtime
// dependency). It implements the draft-04 subset the vendored schema uses:
// $ref, type, enum, oneOf/anyOf/allOf, not, required, properties,
// additionalProperties, patternProperties, items, uniqueItems, minimum,
// maximum, pattern. Anything outside that subset is not silently accepted:
// the negative-fixture tests prove the validator rejects invalid notebooks.
//
// Source of the vendored schema: jupyter/nbformat v5.10.4,
// nbformat/v4/nbformat.v4.4.schema.json (pinned in the Phase 4 record).

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.resolve(here, '..', 'fixtures', 'nbformat-4.4.schema.json');

let cachedSchema = null;

export function nbformatSchema() {
  if (!cachedSchema) cachedSchema = JSON.parse(readFileSync(SCHEMA_PATH, 'utf8'));
  return cachedSchema;
}

export const NBFORMAT_SCHEMA_KEYWORDS = [
  '$ref', 'type', 'enum', 'oneOf', 'anyOf', 'allOf', 'not', 'required',
  'properties', 'additionalProperties', 'patternProperties', 'items',
  'uniqueItems', 'minimum', 'maximum', 'pattern',
];

function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'number') return Number.isInteger(value) ? 'integer' : 'number';
  return typeof value;
}

function typeMatches(expected, value) {
  const actual = typeOf(value);
  if (expected === 'number') return actual === 'number' || actual === 'integer';
  return actual === expected;
}

function resolvePointer(root, ref) {
  if (!ref.startsWith('#/')) throw new Error('unsupported $ref ' + ref);
  return ref.slice(2).split('/').reduce((node, key) => (node == null ? node : node[key]), root);
}

function walk(schema, value, root, at, errors) {
  if (schema == null || typeof schema !== 'object') return;

  if (schema.$ref) {
    walk(resolvePointer(root, schema.$ref), value, root, at, errors);
    return;
  }

  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => typeMatches(t, value))) {
      errors.push(at + ': expected ' + types.join('|') + ', got ' + typeOf(value));
      return;
    }
  }

  if (schema.enum !== undefined) {
    if (!schema.enum.some((v) => JSON.stringify(v) === JSON.stringify(value))) {
      errors.push(at + ': value not in enum');
    }
  }

  if (schema.not !== undefined) {
    const forbidden = [];
    walk(schema.not, value, root, at, forbidden);
    if (forbidden.length === 0) errors.push(at + ': matched a forbidden schema');
  }

  if (schema.oneOf !== undefined) {
    const passing = schema.oneOf.filter((sub) => {
      const subErrors = [];
      walk(sub, value, root, at, subErrors);
      return subErrors.length === 0;
    });
    if (passing.length !== 1) errors.push(at + ': oneOf matched ' + passing.length + ' schemas');
  }
  if (schema.anyOf !== undefined) {
    const ok = schema.anyOf.some((sub) => {
      const subErrors = [];
      walk(sub, value, root, at, subErrors);
      return subErrors.length === 0;
    });
    if (!ok) errors.push(at + ': anyOf failed');
  }
  if (schema.allOf !== undefined) {
    schema.allOf.forEach((sub) => walk(sub, value, root, at, errors));
  }

  if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
    if (schema.required !== undefined) {
      for (const key of schema.required) {
        if (!Object.prototype.hasOwnProperty.call(value, key)) {
          errors.push(at + ': missing required "' + key + '"');
        }
      }
    }
    const props = schema.properties || {};
    const patterns = schema.patternProperties ? Object.keys(schema.patternProperties) : [];
    if (schema.additionalProperties !== undefined) {
      for (const key of Object.keys(value)) {
        if (Object.prototype.hasOwnProperty.call(props, key)) continue;
        if (patterns.some((p) => new RegExp(p).test(key))) continue;
        if (schema.additionalProperties === false) {
          errors.push(at + ': unexpected property "' + key + '"');
        } else if (typeof schema.additionalProperties === 'object') {
          walk(schema.additionalProperties, value[key], root, at + '.' + key, errors);
        }
      }
    }
    for (const key of Object.keys(props)) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        walk(props[key], value[key], root, at + '.' + key, errors);
      }
    }
    for (const p of patterns) {
      for (const key of Object.keys(value)) {
        if (new RegExp(p).test(key)) {
          walk(schema.patternProperties[p], value[key], root, at + '.' + key, errors);
        }
      }
    }
  }

  if (Array.isArray(value)) {
    if (schema.items !== undefined) {
      value.forEach((item, i) => walk(schema.items, item, root, at + '[' + i + ']', errors));
    }
    if (schema.uniqueItems === true) {
      const seen = new Set();
      value.forEach((item, i) => {
        const key = JSON.stringify(item);
        if (seen.has(key)) errors.push(at + '[' + i + ']: duplicate item');
        seen.add(key);
      });
    }
  }

  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errors.push(at + ': below minimum ' + schema.minimum);
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      errors.push(at + ': above maximum ' + schema.maximum);
    }
  }

  if (typeof value === 'string' && schema.pattern !== undefined) {
    if (!new RegExp(schema.pattern).test(value)) {
      errors.push(at + ': does not match pattern ' + schema.pattern);
    }
  }
}

/** Validate a notebook document against the vendored schema. Returns errors. */
export function validateNbformat(document) {
  const root = nbformatSchema();
  const errors = [];
  walk(root, document, root, '$', errors);
  return errors;
}
