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
  expect(screen.queryByText(/sample data/i)).not.toBeInTheDocument();
});

test('offers clearly labelled sample posts when the service is down', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  global.fetch = jest.fn().mockRejectedValue(new Error('down'));
  render(<App />);
  search('reactjs');
  userEvent.click(await screen.findByRole('button', { name: /view sample posts/i }));
  expect(screen.getByText(/not real reddit posts/i)).toBeInTheDocument();
});
