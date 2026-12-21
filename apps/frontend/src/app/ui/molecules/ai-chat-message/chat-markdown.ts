import { Tokens, lexer } from 'marked';
import { Entry } from '../../../entries/entry.model';
import { EntryViewModel, toEntryViewModel } from '../../../entries/entry-view-model';

export interface TableCell {
  align: string | null;
  children: ChatNode[];
}

/** A Markdown reply as a tree that the template renders, with the entry tags turned into entries. */
export type ChatNode =
  | { type: 'text'; text: string }
  | { type: 'entry'; entry: EntryViewModel }
  | { type: 'heading'; depth: number; children: ChatNode[] }
  | { type: 'list'; ordered: boolean; start: number; items: ChatNode[][] }
  | { type: 'table'; header: TableCell[]; rows: TableCell[][] }
  | { type: 'link'; href: string; children: ChatNode[] }
  | { type: 'code' | 'codespan'; text: string }
  | { type: 'hr' | 'br' }
  | { type: 'paragraph' | 'blockquote' | 'strong' | 'em' | 'del' | 'group'; children: ChatNode[] };

const ENTRY_TAG = /<entry\s+id=(\d+)\s*\/>/g;
// Markdown reads the tag as HTML and swallows what follows it: hide it behind private characters.
const HIDDEN_ENTRY_TAG = /\uE000(\d+)\uE001/;

export function parseChatMarkdown(text: string, entries: Entry[]): ChatNode[] {
  return toNodes(lexer(text.replace(ENTRY_TAG, '\uE000$1\uE001')), entries);
}

function toNodes(tokens: Tokens.Generic[], entries: Entry[]): ChatNode[] {
  return tokens.flatMap((token) => toNode(token, entries));
}

function toNode(token: Tokens.Generic, entries: Entry[]): ChatNode | ChatNode[] {
  const children = () => toNodes(token.tokens ?? [], entries);

  switch (token.type) {
    case 'space':
    case 'def':
      return [];
    case 'hr':
    case 'br':
      return { type: token.type };
    case 'heading':
      return { type: 'heading', depth: token['depth'], children: children() };
    case 'paragraph':
    case 'blockquote':
    case 'strong':
    case 'em':
    case 'del':
      return { type: token.type, children: children() };
    case 'link':
      return { type: 'link', href: token['href'], children: children() };
    case 'list': {
      const { ordered, start, items } = token as Tokens.List;
      return { type: 'list', ordered, start: start || 1, items: items.map((item) => toNodes(item.tokens, entries)) };
    }
    case 'table': {
      const { header, rows } = token as Tokens.Table;
      const cells = (row: Tokens.TableCell[]) =>
        row.map(({ align, tokens }) => ({ align, children: toNodes(tokens, entries) }));
      return { type: 'table', header: cells(header), rows: rows.map(cells) };
    }
    case 'code':
    case 'codespan':
      // Models sometimes write an entry tag as code: still show the entry.
      return HIDDEN_ENTRY_TAG.test(token['text'])
        ? textNodes(token['text'], entries)
        : { type: token.type, text: token['text'] };
    default:
      // HTML and images are shown as text: a reply must not load anything.
      return token.tokens ? { type: 'group', children: children() } : textNodes(token['text'] ?? token.raw, entries);
  }
}

function textNodes(text: string, entries: Entry[]): ChatNode[] {
  // Splitting on a group alternates between texts and entry ids.
  return text.split(HIDDEN_ENTRY_TAG).flatMap((part, index): ChatNode[] => {
    if (index % 2 === 0) {
      return part === '' ? [] : [{ type: 'text', text: part }];
    }
    const entry = entries.find((candidate) => candidate.id === Number(part));
    return entry ? [{ type: 'entry', entry: toEntryViewModel(entry) }] : [];
  });
}
