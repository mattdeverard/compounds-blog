import './styles.css';

import { BrowserRouter, Route, Routes } from 'react-router-dom';

import { BlogIndex } from './blog/BlogIndex';
import { BlogNotFound } from './blog/BlogNotFound';
import { BlogPostPage } from './blog/BlogPostPage';

export function BlogApp() {
  return (
    <Routes>
      <Route element={<BlogIndex />} path="/" />
      <Route element={<BlogIndex />} path="/blog" />
      <Route element={<BlogPostPage />} path="/:slug" />
      <Route element={<BlogPostPage />} path="/blog/:slug" />
      <Route element={<BlogNotFound />} path="*" />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <BlogApp />
    </BrowserRouter>
  );
}
