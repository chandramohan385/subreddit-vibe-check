// Invented posts, shown only when the user asks for the demo while the data service is down.
const titles = [
    ["I love how simple this library makes state management", 214, 38],
    ["Terrible experience: the update broke everything and support is awful", 96, 71],
    ["Which testing setup do you use in 2026?", 41, 55],
    ["Finally shipped my first app and I am so happy and proud", 502, 64],
    ["Weekly discussion thread", 12, 130],
    ["This bug is horrible and I hate debugging it", 77, 29],
    ["Great free guide with excellent examples for beginners", 318, 22],
    ["How do you structure large projects?", 58, 47],
]

const samplePosts = titles.map(([title, score, num_comments], index) => ({
    id: `sample-${index}`,
    title,
    score,
    num_comments,
    author: "sample_user",
    permalink: "/",
}))

export default samplePosts
