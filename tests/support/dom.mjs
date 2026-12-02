/**
 * Browser globals for the Node test run.
 *
 * A few converters parse markup with `DOMParser` (TTML, XLSX/ODS, XML data,
 * document text extraction). Node has no DOM, so the matrix tests install a
 * small standards-compliant implementation before importing them.
 */
import { DOMParser } from 'linkedom'

globalThis.DOMParser ??= DOMParser
