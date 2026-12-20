export type Category = { id: string; name: string; slug: string; color: string | null };
export type Post = {
  id: string; title: string; slug: string; excerpt: string | null; content: string;
  cover_image: string | null; published_at: string | null; created_at: string;
  views_count: number; is_breaking: boolean; category: Category | null;
};
