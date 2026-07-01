/**
 * Natural Language Date Parser
 * Parses expressions like "tomorrow", "today", "in 3 days", "next friday"
 * to automatically assign due dates.
 */
export function parseNaturalLanguageDate(text) {
    const now = new Date();
    let dueDate = null;
    let taskText = text;

    // Define rules for natural date matching
    const rules = [
        {
            regex: /\b(today)\b/i,
            getDate: () => {
                const d = new Date(now);
                d.setHours(18, 0, 0, 0); // Default to 6 PM
                return d;
            }
        },
        {
            regex: /\b(tomorrow)\b/i,
            getDate: () => {
                const d = new Date(now);
                d.setDate(d.getDate() + 1);
                d.setHours(18, 0, 0, 0);
                return d;
            }
        },
        {
            regex: /\bin\s+(\d+)\s+days?\b/i,
            getDate: (match) => {
                const days = parseInt(match[1], 10);
                const d = new Date(now);
                d.setDate(d.getDate() + days);
                d.setHours(18, 0, 0, 0);
                return d;
            }
        },
        {
            regex: /\bin\s+(\d+)\s+weeks?\b/i,
            getDate: (match) => {
                const weeks = parseInt(match[1], 10);
                const d = new Date(now);
                d.setDate(d.getDate() + weeks * 7);
                d.setHours(18, 0, 0, 0);
                return d;
            }
        },
        {
            regex: /\bnext\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
            getDate: (match) => {
                const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
                const targetDay = daysOfWeek.indexOf(match[1].toLowerCase());
                const d = new Date(now);
                const currentDay = d.getDay();
                let daysToAdd = targetDay - currentDay;
                if (daysToAdd <= 0) daysToAdd += 7;
                d.setDate(d.getDate() + daysToAdd);
                d.setHours(18, 0, 0, 0);
                return d;
            }
        }
    ];

    for (const rule of rules) {
        const match = text.match(rule.regex);
        if (match) {
            dueDate = rule.getDate(match);
            // Remove the matched text and normalize spaces
            taskText = text.replace(rule.regex, '').replace(/\s+/g, ' ').trim();
            break;
        }
    }

    return { taskText, dueDate };
}
