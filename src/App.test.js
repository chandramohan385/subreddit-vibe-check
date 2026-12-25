import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

const search = (name) => {
  userEvent.type(screen.getByPlaceholderText(/enter subreddit name/i), name);
  userEvent.click(screen.getByRole('button', { name: /analyze/i }));
};

afterEach(() => jest.restoreAllMocks());

test('shows analysed posts from the API', async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({
      data: [{ id: '1', title: 'I love this great tool', score: 5, author: 'a', permalink: '/r/x/1', num_comments: 2 }],
    }),
  });
  render(<App />);
  search('reactjs');
  expect(await screen.findByText('I love this great tool')).toBeInTheDocument();
  expect(global.fetch.mock.calls[0][0]).toContain('subreddit=reactjs');
  expect(screen.queryByText(/saved posts/i)).not.toBeInTheDocument();
});

test('points to the saved subreddits when every service is down', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  global.fetch = jest.fn().mockRejectedValue(new Error('down'));
  render(<App />);
  search('cats');
  expect(await screen.findByText(/pick a saved subreddit/i)).toBeInTheDocument();
  userEvent.click(screen.getByRole('button', { name: 'r/reactjs' }));
  expect(screen.getByText(/saved posts in r\/reactjs from .*2026/i)).toBeInTheDocument();
  expect(screen.queryByText(/not responding/i)).not.toBeInTheDocument();
});

test('falls back to saved posts for a saved subreddit', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  global.fetch = jest.fn().mockRejectedValue(new Error('down'));
  render(<App />);
  search('ReactJS');
  expect(await screen.findByText(/saved posts in r\/reactjs/i)).toBeInTheDocument();
});

test('uses the second source when the first one fails, and shows the post dates', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  global.fetch = jest.fn()
    .mockResolvedValueOnce({ ok: false, status: 500 })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: [{ id: '2', title: 'Backup post', score: 1, permalink: '/r/x/2', num_comments: 0, created_utc: 1791849600 }],
      }),
    });
  render(<App />);
  search('r/reactjs');
  expect(await screen.findByText('Backup post')).toBeInTheDocument();
  expect(global.fetch.mock.calls[1][0]).toContain('pullpush.io');
  expect(global.fetch.mock.calls[1][0]).toContain('subreddit=reactjs&');
  expect(screen.getByText(/1 posts? from 1\d Oct 2026/)).toBeInTheDocument();
});

test('says so when a subreddit has no posts', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ data: [] }) });
  render(<App />);
  search('nothinghere');
  expect(await screen.findByText(/no posts found for r\/nothinghere/i)).toBeInTheDocument();
});
