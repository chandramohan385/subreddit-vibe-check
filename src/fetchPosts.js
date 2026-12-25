// Public Reddit archives, tried in order. Both allow requests from the browser.
const sources = [
    {
        url: (name) => `https://arctic-shift.photon-reddit.com/api/posts/search?subreddit=${name}&limit=50&sort=desc`,
        timeout: 10000,
    },
    {
        // Slower, and its newest posts can be weeks old
        url: (name) => `https://api.pullpush.io/reddit/search/submission/?subreddit=${name}&size=50&sort=desc&sort_type=created_utc`,
        timeout: 30000,
    },
];

const fetchFrom = async ({ url, timeout }, name) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
        const response = await fetch(url(name), { signal: controller.signal });
        if (!response.ok) throw new Error(`API returned status: ${response.status}`);
        const { data } = await response.json();
        if (!Array.isArray(data)) throw new Error("API returned no post list");
        return data;
    } finally {
        clearTimeout(timer);
    }
};

// Returns the latest posts, or throws if every source fails.
const fetchPosts = async (subreddit) => {
    let lastError;
    for (const source of sources) {
        try {
            return await fetchFrom(source, encodeURIComponent(subreddit));
        } catch (error) {
            console.warn("Reddit source failed:", error.message);
            lastError = error;
        }
    }
    throw lastError;
};

export default fetchPosts;
