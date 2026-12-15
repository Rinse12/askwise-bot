import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";
import { buildThreadContext, createMentionRegex, mentionsBot } from "../src/mentions.js";
import { formatFailure, parseRegisteredAddress } from "../src/registry.js";

const regex = createMentionRegex("askwise.bso");
const matches = (text: string) => regex.test(text);

describe("bot names", () => {
    it("requires a .bso name and preserves the configured subdomain", () => {
        expect(() => loadConfig({ BOT_NAME: "askwise.eth" })).toThrow(/\.bso/);
        const bot = loadConfig({ BOT_NAME: "AskWise.Team.bso" });
        expect(bot.botName).toBe("askwise.team.bso");
        const mention = createMentionRegex(bot.botName);
        expect(mention.test("@askwise.team.bso")).toBe(true);
        expect(mention.test("@askwise.bso")).toBe(false);
    });
});

describe("createMentionRegex", () => {
    it.each(["@askwise is this true?", "hey @AskWise.", "@askwise.bso explain", "ask u/askwise.bso", "askwise.bso, thoughts?", "(@askwise)", "@askwise.bso"])(
        "matches %s",
        (text) => expect(matches(text)).toBe(true)
    );
    it.each(["askwise is cool", "@askwisefan", "email me@askwise.bso", "https://x.com/askwise.bso", "askwise.bso.com", "@askwise_2", "@askwise.eth", "askwise.eth", "u/askwise.eth", "@askwise.bso.eth"])(
        "does not match %s",
        (text) => expect(matches(text)).toBe(false)
    );
});

describe("mentionsBot", () => {
    it("checks a post's title and content", () => {
        expect(mentionsBot({ cid: "a", title: "@askwise explain X", content: "details" }, regex)).toBe(true);
        expect(mentionsBot({ cid: "a", title: "a question", content: "@askwise ?" }, regex)).toBe(true);
    });
    it("checks a nested reply's content", () => {
        expect(mentionsBot({ cid: "r", depth: 3, content: "@askwise is this true" }, regex)).toBe(true);
        expect(mentionsBot({ cid: "r", depth: 3, content: "no mention" }, regex)).toBe(false);
    });
});

describe("buildThreadContext", () => {
    it("renders the thread from the post down to the calling comment", () => {
        const context = buildThreadContext({ cid: "m", depth: 2, content: "@askwise is this true?", author: { address: "carol.bso" } }, [
            { cid: "p", depth: 0, title: "Claim", content: "The moon is cheese", author: { address: "alice.bso", displayName: "Alice" } },
            { cid: "r", depth: 1, content: "source?", author: { address: "bob.bso" } }
        ]);
        expect(context).toContain("[post] Alice (alice.bso):\nTitle: Claim\nThe moon is cheese");
        expect(context).toContain("[reply depth 1] bob.bso:\nsource?");
        expect(context.endsWith("[comment calling you] carol.bso:\n@askwise is this true?")).toBe(true);
    });
});

describe("parseRegisteredAddress", () => {
    it("finds a domain or a public key", () => {
        expect(parseRegisteredAddress({ title: "Register", content: "memes.bso" })).toBe("memes.bso");
        expect(parseRegisteredAddress({ title: "please add tech.news.bso." })).toBe("tech.news.bso");
        expect(parseRegisteredAddress({ title: "please add news.eth thanks" })).toBeUndefined();
        expect(parseRegisteredAddress({ title: "news.bso.eth" })).toBeUndefined();
        expect(parseRegisteredAddress({ title: "news.eth", content: "news.bso" })).toBe("news.bso");
        const key = "12D3KooWJJcSwxH2F3sFL7YCNDLD95kBczEfkHpPNdxcjZwR2X2Y";
        expect(parseRegisteredAddress({ content: `my community ${key}` })).toBe(key);
        expect(parseRegisteredAddress({ title: "hello" })).toBeUndefined();
    });
});

describe("formatFailure", () => {
    it("lists the problems and the fix", () => {
        expect(formatFailure("askwise.bso", { ok: false, address: "memes.bso", problems: ["a", "b"], fix: "do x." })).toBe(
            "❌ askwise.bso is not installed in memes.bso:\n\n- a\n- b\n\nTo fix it: do x."
        );
    });
});
