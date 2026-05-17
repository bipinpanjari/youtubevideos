import natural from 'natural';

const tokenizer = new natural.WordTokenizer();
const TfIdf = natural.TfIdf;

// Common stop words to filter out
const STOP_WORDS = new Set([
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
    'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
    'to', 'was', 'will', 'with', 'this', 'these', 'those', 'their',
]);

/**
 * Extract keywords from text using TF-IDF
 */
export function extractKeywords(
    text: string,
    maxKeywords: number = 5
): string[] {
    // Tokenize and clean
    const tokens = tokenizer.tokenize(text.toLowerCase()) || [];

    // Filter out stop words and short words
    const filtered = tokens.filter(
        token => token.length > 2 && !STOP_WORDS.has(token)
    );

    // Use TF-IDF for keyword extraction
    const tfidf = new TfIdf();
    tfidf.addDocument(filtered.join(' '));

    const keywords: Array<{ term: string; score: number }> = [];
    tfidf.listTerms(0).forEach((item: any) => {
        keywords.push({ term: item.term, score: item.tfidf });
    });

    // Sort by score and return top keywords
    return keywords
        .sort((a, b) => b.score - a.score)
        .slice(0, maxKeywords)
        .map(k => k.term);
}

/**
 * Extract visual concepts from text
 */
export function extractVisualConcepts(text: string, category: string): {
    primary: string;
    secondary: string[];
} {
    const keywords = extractKeywords(text, 10);

    // Identify nouns and verbs as visual concepts
    const lexicon = new natural.Lexicon('EN', 'N', 'V');
    const ruleSet = new natural.RuleSet('EN');
    const tagger = new natural.BrillPOSTagger(lexicon, ruleSet);

    const tokens = tokenizer.tokenize(text) || [];
    const tagged = tagger.tag(tokens);

    const nouns = tagged.taggedWords
        .filter((word: any) => word.tag.startsWith('NN'))
        .map((word: any) => word.token.toLowerCase());

    const verbs = tagged.taggedWords
        .filter((word: any) => word.tag.startsWith('VB'))
        .map((word: any) => word.token.toLowerCase());

    // Combine and deduplicate
    const concepts = [...new Set([...nouns, ...verbs])];

    return {
        primary: concepts[0] || keywords[0] || category,
        secondary: concepts.slice(1, 5),
    };
}

/**
 * Split text into sentences
 */
export function splitIntoSentences(text: string): string[] {
    // Simple sentence splitting (can be improved with NLP library)
    return text
        .split(/[.!?]+/)
        .map(s => s.trim())
        .filter(s => s.length > 0);
}

/**
 * Analyze script and extract structured data
 */
export function analyzeScript(script: string, category: string): Array<{
    text: string;
    keywords: string[];
    visualConcepts: { primary: string; secondary: string[] };
    duration: number;
}> {
    const sentences = splitIntoSentences(script);
    const WORDS_PER_MINUTE = 150;

    return sentences.map(sentence => {
        const keywords = extractKeywords(sentence);
        const visualConcepts = extractVisualConcepts(sentence, category);

        // Calculate duration based on word count
        const wordCount = sentence.split(/\s+/).length;
        const duration = Math.max((wordCount / WORDS_PER_MINUTE) * 60, 2);

        return {
            text: sentence,
            keywords,
            visualConcepts,
            duration,
        };
    });
}
