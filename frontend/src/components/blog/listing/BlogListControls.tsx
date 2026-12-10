'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { ArrowDownUp, PenSquare, Search, Tag, X } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { Badge, Button, Card, Input, Pagination, Select } from '@/components/ui';
import { BlogPostSortBy } from '@/types/blog';
import { Role } from '@/types/enums';

export interface BlogListControlsProps {
  basePath: string;
  search?: string;
  tag?: string;
  author?: string;
  sortBy: BlogPostSortBy;
  sortOrder: 'asc' | 'desc';
  page: number;
  totalPages: number;
  total: number;
  showSearchBar?: boolean;
  showPagination?: boolean;
}

const SORT_OPTIONS: { value: BlogPostSortBy; label: string }[] = [
  { value: 'publishedAt', label: 'Published Date' },
  { value: 'likesCount', label: 'Most Liked' },
  { value: 'commentsCount', label: 'Most Discussed' },
  { value: 'title', label: 'Title' },
  { value: 'createdAt', label: 'Created Date' },
];

export function BlogListControls({
  basePath,
  search = '',
  tag = '',
  author = '',
  sortBy,
  sortOrder,
  page,
  totalPages,
  total,
  showSearchBar = true,
  showPagination = false,
}: BlogListControlsProps) {
  const router = useRouter();
  const { user } = useAuth();

  const [searchInput, setSearchInput] = React.useState(search);
  const [tagInput, setTagInput] = React.useState(tag);

  React.useEffect(() => {
    setSearchInput(search);
  }, [search]);

  React.useEffect(() => {
    setTagInput(tag);
  }, [tag]);

  const navigateWithParams = React.useCallback(
    (overrides: {
      search?: string;
      tag?: string;
      author?: string;
      sortBy?: BlogPostSortBy;
      sortOrder?: 'asc' | 'desc';
      page?: number;
    }) => {
      const params = new URLSearchParams();
      const nextSearch = overrides.search !== undefined ? overrides.search : searchInput;
      const nextTag = overrides.tag !== undefined ? overrides.tag : tagInput;
      const nextAuthor = overrides.author !== undefined ? overrides.author : author;
      const nextSortBy = overrides.sortBy ?? sortBy;
      const nextSortOrder = overrides.sortOrder ?? sortOrder;
      const nextPage = overrides.page ?? 1;

      if (showSearchBar && nextSearch.trim()) params.set('search', nextSearch.trim());
      if (showSearchBar && nextTag.trim()) params.set('tag', nextTag.trim());
      if (nextAuthor.trim()) params.set('author', nextAuthor.trim());
      if (nextSortBy && nextSortBy !== 'publishedAt') params.set('sortBy', nextSortBy);
      if (nextSortOrder && nextSortOrder !== 'desc') params.set('sortOrder', nextSortOrder);
      if (nextPage > 1) params.set('page', String(nextPage));

      const qs = params.toString();
      router.push(`${basePath}${qs ? `?${qs}` : ''}`);
    },
    [author, basePath, router, searchInput, showSearchBar, sortBy, sortOrder, tagInput],
  );

  if (showPagination) {
    return (
      <Pagination
        page={page}
        totalPages={totalPages}
        total={total}
        onPageChange={(nextPage) => navigateWithParams({ page: nextPage })}
      />
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWithParams({ page: 1 });
  };

  const hasActiveFilters = Boolean(search.trim() || tag.trim() || author.trim());
  const canWrite = user?.role === Role.REGISTERED_USER;

  return (
    <Card className="space-y-4">
      <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-12 md:items-end">
        {showSearchBar && (
          <>
            <div className="md:col-span-5">
              <Input
                label="Search Stories"
                placeholder="Search title, destination, or keywords..."
                maxLength={100}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>

            <div className="md:col-span-3">
              <Input
                label="Filter by Tag"
                placeholder="e.g. egypt, travel-tips"
                maxLength={50}
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
              />
            </div>
          </>
        )}

        <div className={showSearchBar ? 'md:col-span-2' : 'md:col-span-4'}>
          <Select
            label="Sort By"
            value={sortBy}
            onChange={(e) =>
              navigateWithParams({
                sortBy: e.target.value as BlogPostSortBy,
                page: 1,
              })
            }
            options={SORT_OPTIONS}
          />
        </div>

        <div className={`flex flex-wrap gap-2 ${showSearchBar ? 'md:col-span-2' : 'md:col-span-8 md:justify-between'}`}>
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              navigateWithParams({
                sortOrder: sortOrder === 'desc' ? 'asc' : 'desc',
                page: 1,
              })
            }
            title={`Sort ${sortOrder === 'desc' ? 'ascending' : 'descending'}`}
          >
            <ArrowDownUp className="h-4 w-4" />
            {sortOrder === 'desc' ? 'Desc' : 'Asc'}
          </Button>

          {showSearchBar && (
            <Button type="submit" variant="primary" className="flex-1">
              <Search className="h-4 w-4" />
              Search
            </Button>
          )}

          {!showSearchBar && canWrite && (
            <Link href="/blog/new">
              <Button variant="primary">
                <PenSquare className="h-4 w-4" />
                Write Story
              </Button>
            </Link>
          )}
        </div>
      </form>

      {(hasActiveFilters || (showSearchBar && canWrite)) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-2">
            {search.trim() && (
              <Badge variant="primary">
                Search: {search}
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    navigateWithParams({ search: '', page: 1 });
                  }}
                  aria-label="Clear search filter"
                  className="ml-1 hover:opacity-75 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            {tag.trim() && (
              <Badge variant="accent">
                <Tag className="h-3 w-3" />
                {tag}
                <button
                  type="button"
                  onClick={() => {
                    setTagInput('');
                    navigateWithParams({ tag: '', page: 1 });
                  }}
                  aria-label="Clear tag filter"
                  className="ml-1 hover:opacity-75 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            {author.trim() && (
              <Badge variant="info">
                Author ID: {author}
                <button
                  type="button"
                  onClick={() => navigateWithParams({ author: '', page: 1 })}
                  aria-label="Clear author filter"
                  className="ml-1 hover:opacity-75 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setTagInput('');
                  navigateWithParams({ search: '', tag: '', author: '', page: 1 });
                }}
                className="text-xs font-semibold text-primary hover:underline underline-offset-2 cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>

          {canWrite && (
            <div className="flex items-center gap-2">
              <Link href="/blog/mine">
                <Button variant="outline" size="sm">
                  My Posts
                </Button>
              </Link>
              <Link href="/blog/new">
                <Button variant="primary" size="sm">
                  <PenSquare className="h-4 w-4" />
                  Write Story
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
