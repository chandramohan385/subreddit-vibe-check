import { Component } from "react";
import { ThreeDots } from "react-loader-spinner"
import Sentiment from 'sentiment';
import "./index.css"
import SearchBar from "../SearchBar";
import VibeScoreBoard from '../VibeScoreBoard'
import SentimentChart from '../SentimentChart'
import AllPosts from "../AllPosts"
import savedPosts from "../../savedPosts"
import fetchPosts from "../../fetchPosts"


const analyzer = new Sentiment();

const getSentimentLabel = (score) => {
    if (score > 2) return "Positive";
    if (score < -2) return "Negative";
    return "Neutral";
};


const formatDate = (seconds) => new Date(seconds * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

// "8 Oct 2026 to 13 Oct 2026", so visitors can see how recent the posts are
const getDateRange = (posts) => {
    const times = posts.map(post => Number(post.created_utc)).filter(Boolean);
    if (times.length === 0) return "";
    const oldest = formatDate(Math.min(...times));
    const newest = formatDate(Math.max(...times));
    return oldest === newest ? newest : `${oldest} to ${newest}`;
};


class SubRedditVibeChecker extends Component {
    state = {
        postList: [],
        searchInput: "",
        avgSentiment: null,
        positiveCount: 0,
        negativeCount: 0,
        neutralCount: 0,
        isLoading: false,
        errorMessage: "",
        savedName: "",
        dateRange: ""
    }

    latestSearch = 0

    updateSearch = (event) => {
        this.setState({ searchInput: event.target.value, errorMessage: "" })
    }

    showPosts = (rawPosts, savedName = "") => {
        const posts = rawPosts.map(post => {
            const sentimentResult = analyzer.analyze(post.title);
            return {
                title: post.title,
                score: post.score,
                author: post.author,
                url: `https://www.reddit.com${post.permalink}`,
                numComments: post.num_comments,
                id: post.id,
                sentiment: sentimentResult.score,
                sentimentLabel: getSentimentLabel(sentimentResult.score)
            };
        });

        const avgSentiment = posts.reduce((sum, p) => sum + p.sentiment, 0) / posts.length;
        const positiveCount = posts.filter(p => p.sentimentLabel === "Positive").length;
        const negativeCount = posts.filter(p => p.sentimentLabel === "Negative").length;
        const neutralCount = posts.filter(p => p.sentimentLabel === "Neutral").length;

        this.setState({ 
            postList: posts, 
            avgSentiment, 
            positiveCount, 
            negativeCount, 
            neutralCount, 
            isLoading: false, 
            searchInput: "",
            errorMessage: "",
            savedName,
            dateRange: getDateRange(rawPosts)
        });
    }

    showSaved = (name) => {
        this.latestSearch += 1; // ignore any search still running
        this.showPosts(savedPosts[name], name);
    }

    onSearchSubmit = async (event) => {
        event.preventDefault();
        const trimmedInput = this.state.searchInput.trim().replace(/^\/?r\//i, "");
        
        if (!trimmedInput) {
            this.setState({ errorMessage: "Please enter a valid subreddit name." });
            return;
        }

        const searchId = ++this.latestSearch;
        this.setState({ isLoading: true, errorMessage: "", postList: [], avgSentiment: null });
        try {
            const posts = await fetchPosts(trimmedInput);
            if (searchId !== this.latestSearch) return; // a newer search has started

            if (posts.length === 0) {
                this.setState({ 
                    isLoading: false, 
                    errorMessage: `No posts found for r/${trimmedInput}.`,
                    searchInput: ""
                });
                return;
            }

            this.showPosts(posts);
        } catch (error) {
            if (searchId !== this.latestSearch) return;
            console.error("Fetch failed:", error);
            const savedName = Object.keys(savedPosts).find(name => name.toLowerCase() === trimmedInput.toLowerCase());
            if (savedName) {
                this.showSaved(savedName);
                return;
            }
            this.setState({ 
                isLoading: false, 
                errorMessage: "The free Reddit data services are not responding. Try again later, or pick a saved subreddit above."
            });
        }
    }

    render() {
        const { searchInput, postList, avgSentiment, positiveCount, negativeCount, neutralCount, isLoading, errorMessage, savedName, dateRange } = this.state
        return (
            <>
                <SearchBar onChangeSearch={this.updateSearch} searchInput={searchInput} onSearchSubmit={this.onSearchSubmit} />
                <div className="saved-picker">
                    <span>Saved examples:</span>
                    {Object.keys(savedPosts).map(name => (
                        <button key={name} type="button" className="saved-button" onClick={() => this.showSaved(name)}>
                            r/{name}
                        </button>
                    ))}
                </div>
                {errorMessage && (
                    <div style={{ color: "#ef4444", textAlign: "center", margin: "15px 0", fontWeight: "600" }}>
                        {errorMessage}
                    </div>
                )}
                {isLoading && (
                    <div className="loader-wrapper">
                        <ThreeDots
                            height="80"
                            width="80"
                            color="#6366f1"
                            visible={true}
                        />
                        <p className="loading-note">Fetching posts. This can take up to 40 seconds.</p>
                    </div>
                )}
                {!isLoading && !errorMessage && dateRange && (
                    <p className="loading-note" role="status">
                        {postList.length} {savedName && "saved "}{postList.length === 1 ? "post" : "posts"}{savedName && ` in r/${savedName}`} from {dateRange}
                    </p>
                )}
                {!isLoading && !errorMessage && <VibeScoreBoard avgSentiment={avgSentiment} />}
                {!isLoading && !errorMessage && <SentimentChart positive={positiveCount} negative={negativeCount} neutral={neutralCount} total={postList.length} />}
                {!isLoading && !errorMessage && <AllPosts posts={postList} />}
            </>
        )
    }
}


export default SubRedditVibeChecker