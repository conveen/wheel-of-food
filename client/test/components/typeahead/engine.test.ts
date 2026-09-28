import { describe, expect, it } from "vitest";

import { SimpleTypeaheadEngine } from "@/components/typeahead/engine";
import type { TypeaheadDataset } from "@/components/typeahead/engine";

function genDataset(terms: string[]): () => TypeaheadDataset {
    return () => ({
        displayName: "Test",
        data: terms.map((term) => ({ term, displayName: term })),
    });
}

describe("SimpleTypeaheadEngine caseInsensitive option", () => {
    it("defaults to case-insensitive matching when unset", () => {
        const engine = new SimpleTypeaheadEngine({});
        expect(engine.caseInsensitive).toBe(true);

        const results = engine.search(genDataset(["New York"]), "new york");
        expect(results.resultSet).toHaveLength(1);
    });

    it("respects an explicit caseInsensitive: false", () => {
        const engine = new SimpleTypeaheadEngine({ caseInsensitive: false });
        expect(engine.caseInsensitive).toBe(false);

        const noMatch = engine.search(genDataset(["New York"]), "new york");
        expect(noMatch.resultSet).toHaveLength(0);

        const match = engine.search(genDataset(["New York"]), "New York");
        expect(match.resultSet).toHaveLength(1);
    });

    it("respects an explicit caseInsensitive: true", () => {
        const engine = new SimpleTypeaheadEngine({ caseInsensitive: true });
        expect(engine.caseInsensitive).toBe(true);
    });
});

describe("SimpleTypeaheadEngine search result context", () => {
    it("bounds contextEnd to the term length", () => {
        const engine = new SimpleTypeaheadEngine({});
        const results = engine.search(genDataset(["NY"]), "New York City");

        // "NY" doesn't contain the query, so it shouldn't match at all here;
        // use a query that does match but would overrun the term if contextEnd
        // were computed incorrectly.
        expect(results.resultSet).toHaveLength(0);

        const overrunResults = engine.search(genDataset(["New"]), "New");
        expect(overrunResults.resultSet).toHaveLength(1);
        const [result] = overrunResults.resultSet;
        expect(result.context.start).toBe(0);
        expect(result.context.end).toBe(3);
        expect(result.context.end).toBeLessThanOrEqual(result.term.length);
    });
});
