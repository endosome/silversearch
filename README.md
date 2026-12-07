# Silversearch
Silversearch is a plug for [Silverbullet](https://silverbullet.md/) implementing full-text search across your space, with the goal of maximum usability out of the box. It's *heavily* based on code from [Omnisearch](https://github.com/scambier/obsidian-omnisearch) (so give this guy a star not me) and as a consequence also uses [Minisearch](https://github.com/lucaong/minisearch) under the hood. When combined with other plugs it can not only search through your markdown files, but also search inside any document, like pdfs or images.

![](https://raw.githubusercontent.com/endosome/silversearch/main/docs/demo.webp)

## Installation
Silversearch is part of the [`Std`](https://silverbullet.md/Repositories/Std) repostitory and can by installed using the [Library Manager](https://silverbullet.md/Library%20Manager). You will have to navigate to `Library/Std/Pages/Library Manager` in *your* space and look for Silversearch under the available libraries and press `Install`.

To use this fork on SilverBullet 3 (tested on 3.0.1), install it through the UI:
1. Open SilverBullet and run **`Library: Manager`** from the command palette (Workbench, **Libraries**).
2. Click **Install...** and enter the URI of a release, for example `ghr:endosome/silversearch@1.3.4/PLUG.md`.
3. Reload the page twice (the first load may still serve the cached client).

Pin a release tag. `ghr:endosome/silversearch@edge/PLUG.md` follows the latest build of `main` and can change under you. To update, use the library's row menu **Update**, or **Remove** and install the new tag; the library lands in `Library/endosome/Silversearch`.

### Using Silversearch instead of SilverBullet 3's search
SilverBullet 3 always runs its own server-side full-text search and has no switch for it. To make Silversearch the search of your space, hide the built-in command and give Silversearch its key in a Library page (the key of `Silversearch: Search` is `Ctrl-s`/`Cmd-s`, which is also the save shortcut of browsers, so many people rebind it):

````markdown
---
tags: meta
---
```space-lua
-- priority: -10
command.update { name = "Space: Search", key = "", mac = "", hide = true }
command.update { name = "Silversearch: Search", key = "Ctrl-Shift-f", mac = "Cmd-Shift-f" }

-- the search button of the action bar opens the built-in search: drop it
local kept = {}
for _, button in ipairs(config.get("actionButtons", {})) do
  if button.command ~= "Space: Search" then
    table.insert(kept, button)
  end
end
config.set("actionButtons", kept)
```
````

The server index stays on (`search.find` from Lua still uses it); only the client side is hidden. The first search in a fresh browser waits for Silversearch to index the space.

## Usage
You can open the search dialog using the `Silversearch: Search` command (`Ctrl-s`/`Cmd-s`). Simply start typing to begin your search, helpful tips for refining your searches will appear at the start. If Silversearch is missing the most up-to-date content, you can rebuild the search database using the `Silversearch: Reindex` command. If you rebuild Silverbullets index, Silversearch will also rebuild, so there is no need to run both commands. The `Silversearch: Clear History` command is used to clear the search history.

Indexing for documents isn't handled by Silversearch, but by other plugs or Space Lua. You can install the following plugs to index specific documents.

- [Silverbullet PDF](https://github.com/MrMugame/silverbullet-pdf): Will index text content from PDFs using PDF.js

A search term longer than 100 characters in the matched text (base64 blobs, minified JSON) is left out of the highlighting, because Firefox refuses to compile a regular expression containing one (`regexp too big`); fixed in 1.3.3.

The search dialog uses SilverBullet's fonts (Inter, iA Writer Mono, or the fonts the theme and the space choose). SilverBullet 3 no longer gives a panel its fonts, so the dialog copies them from the main page; fixed in 1.3.4.

Files that match the `ignore` setting, and documents of a type no installed plug indexes (html, json, audio, ...), are skipped without a warning. A reindex ends with one line in the browser console that counts the indexed, ignored and skipped files.

If you are missing something and want to write your own indexer, you can look into the [API](#API) section.

## Keybinds
- `Esc`: Closes Search Modal
- `Enter`: Opens currently selected result
- `Alt-Enter`: Inserts a link to the search result at the current cursor
- `Ctrl-Enter`: Opens the result in a new tab
- `ArrowUp/ArrowDown`: Moves through the results
- `Ctrl-ArrowUp/ArrowDown`: Moves through the history

## Settings
Silversearch can be configured using SpaceLua

```lua
config.set {
  silversearch = {
    -- Weighs specific fields more
    weights = {
      basename = 15
      -- Also available: tags, aliases, directory, displayName, content
    },
    -- Weighs pages with specific attributes set through frontmatter more if that attribute is included in the search
    weightCustomProperties = {
      books = 10
    },
    -- Files that have been edited more recently than, will be weighed more. Options are "day", "week", "month" or "disabled"
    recencyBoost = "week",
    -- Rank specific folders down
    downrankedFoldersFilters = {"Library/"},
    -- Normalize diatrics in queries and search terms. Words like "brûlée" or "žluťoučký" will be indexed as "brulee" and "zlutoucky".
    ignoreDiacritics = true,
    -- Similar to `ignoreDiacritics` but for arabic diatritics
    ignoreArabicDiacritics = false,
    -- Breaks urls down into searchable words
    tokenizeUrls = true,
    -- Breaks words seperated with camel case into searchable words
    splitCamelCase = true,
    -- Increases the fuzziness of the full-text search, options are "0", "1", "2"
    fuzziness = "1",
    -- Puts newlines into the excerpts as opposed to rendering it as one continous string
    renderLineReturnInExcerpts = true,
    -- You can specify paths to ignore while indexing here using git ignore syntax (You have to Reindex for it to take effect)
    ignore = {
      "API/**"
    },
    -- Loads additional tokenizers, see the "Language support" section for more info
    tokenizers = {
      ["Library/bob/tokenizer.js"] = {
        -- These options will be different for different tokenizers
        maxWordLength = 10
      }
    }
  }
}
```

## Language support
Silversearch makes an effort to support as many languages as possible, which isn't always possible. RTL languages for example aren't really supported by Silverbullet and thus it also doesn't make sense for Silversearch to support them. Most Latin languages work well out of the box, like English, German, French, etc. Other languages like Chinese don't work so well by default, because the tokenization (i.e. the breaking of text into smaller sections, which are later compared, generally "words") is way more complex than in English. This can be improved by installing a purpose build tokenizer. Available tokenizers are lisited below. If you are missing a tokenizer, you can implement your own, the description of the api can be found in the [API](#API) section.

- [Chinese (using `jieba-wasm`)](https://github.com/LelouchHe/silversearch-chinese-tokenizer)
- [Japanese (bi-gram, no dictionary)](https://github.com/rinoshiyo/silversearch-japanese-tokenizer)

## API
To integrate Silversearch with SpaceLua, use the following syscalls:

- `silversearch.search(searchTerm: string, options: { singleFilePath?: string, silent?: boolean }): Promise<ResultPage[]>`: Searches the database using the `searchTerm`, which supports all functions the normal search also supports (e.g. `ext`, etc.). If `singleFilePath` is provided it will only search the provided file. If `silent` is true, it will not show any notifications when a reindex happens. The function will return an array of [`ResultPage`](https://github.com/MrMugame/silversearch/blob/5c4a3b57a8f92336c5e2b1ae29ff9d4b668cd470/shared/global.ts#L6)
- `silversearch.openSearch(defaultQuery: string = ""): void`: This opens the search modal. If a default query is provided it will be inserted into the search field.
- `silversearch.reindex(silent: boolean = false): void`: Rebuilds the search database. If `silent` is true it will not show any notifications.

When Silversearch indexes a document, it will fire the `silversearch:index` event to query the content. SpaceLua or plugs can respond with content. If nobody responds, the document won't be indexed. If multiple listeners respond, an error will be thrown and the document also won't be indexed. The return type for listeners looks like this

```ts
type ExtractionResult = {
  // The document content as a string, this should be fairly straightforward
  content: string:
  // If a document took a lot of processing power to generate, it makes
  // sense to store it across reloads. The default is "session"
  cacheMode?: "persistent" | "session";
  // This type is defined in shared/global.ts. It's used to map an offset in
  // the document content to a link tail (i.e `@42`, `#foo`). If a document
  // viewer implements navigation based on that, it can navigate the offset of
  // a search result to the correct place.
  navigationMap?: NavigationMap;
};
```

Silversearch can load custom tokenizers. These aren't plugs for the sole reason that minisearch can't handle asynchronous tokenization. They are rather ESM Javascript files, which are directly loaded by Silversearch to tokenize content. The generaly api looks as follows

```ts
export async function init(config: Record<string, any>) {
  // `config` is the object passed to the settings option of this tokenizer
  console.log(config);

  // Do Initialization stuff
}

export function isTokenizable(text: string): boolean {
  // If this returns true for a given piece of string, Silversearch will call `tokenize()` to get tokens from the text
  return true;
}

export function tokenize(text: string): string[] {
  // This should return the tokenized text
  return text.split(" ");
}
```

## LICENSE
Silversearch is licensed under [GPL-3](https://tldrlegal.com/license/gnu-general-public-license-v3-(gpl-3)).
