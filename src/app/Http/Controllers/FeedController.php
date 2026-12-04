<?php

namespace App\Http\Controllers;

use App\Http\Requests\FeedRequest;
use App\Http\Requests\ReorderFeedsRequest;
use App\Models\Feed;
use App\Models\MediaFile;
use App\Services\FeedItemOrderingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class FeedController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $feeds = Auth::user()->feeds()->inDisplayOrder()->get();

        if (request()->expectsJson()) {
            return response()->json($feeds);
        }

        return redirect()->route('dashboard');
    }

    public function reorder(ReorderFeedsRequest $request): RedirectResponse
    {
        $user = $request->user();
        $positions = array_flip(array_map(intval(...), $request->validated('feed_ids')));

        DB::transaction(function () use ($user, $positions): void {
            $feeds = $user->feeds()->orderBy('id')->lockForUpdate()->pluck('id');

            if ($feeds->count() !== count($positions) || $feeds->contains(fn (int $id): bool => ! isset($positions[$id]))) {
                throw ValidationException::withMessages([
                    'feed_ids' => 'The feed list has changed. Cancel and reopen Reorder feeds to try again.',
                ]);
            }

            foreach ($feeds as $id) {
                $user->feeds()->whereKey($id)->toBase()->update(['position' => $positions[$id]]);
            }
        });

        return redirect()->route('dashboard')->with('success', 'Feed order saved.');
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(FeedRequest $request)
    {
        $validated = $request->validated();

        $slug = $this->generateUniqueSlug($validated['title']);

        $feed = Auth::user()->feeds()->make([
            'title' => $validated['title'],
            'description' => $validated['description'] ?? null,
            'website_url' => $validated['website_url'] ?? null,
            'slug' => $slug,
            'user_guid' => Str::uuid(),
            'is_public' => $validated['is_public'] ?? false,
            'is_hidden_from_selector' => $validated['is_hidden_from_selector'] ?? false,
            'feed_type' => $validated['feed_type'] ?? 'append',
        ]);
        $feed->token = Str::random(64);
        $feed->save();

        return redirect()->route('feeds.edit', $feed)->with('success', 'Feed created successfully!');
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Feed $feed)
    {
        Gate::authorize('update', $feed);

        $direction = $feed->feed_type->isStatic() ? 'asc' : 'desc';

        $feed->load([
            'items' => fn ($q) => $feed->feed_type->isStatic()
                ? $q->reorder()->orderBy('sequence', 'asc')
                : $q->reorder()->orderBy('created_at', 'desc'),
            'items.libraryItem',
            'items.libraryItem.mediaFile.chapters',
        ]);

        $userLibraryItems = Auth::user()->libraryItems()->with('mediaFile.chapters')->orderBy('created_at', 'desc')->get();

        return Inertia::render('feeds/edit', [
            'feed' => $feed,
            'userLibraryItems' => $userLibraryItems,
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(FeedRequest $request, Feed $feed, FeedItemOrderingService $feedItemOrdering)
    {
        Gate::authorize('update', $feed);

        $validated = $request->validated();

        DB::transaction(function () use (&$feed, $validated, $feedItemOrdering): void {
            $feed = Feed::lockForUpdate()->findOrFail($feed->id);
            $wasStatic = $feed->feed_type->isStatic();

            $feed->update([
                'title' => $validated['title'],
                'description' => $validated['description'] ?? null,
                'website_url' => $validated['website_url'] ?? null,
                'is_public' => $validated['is_public'] ?? false,
                'is_hidden_from_selector' => $validated['is_hidden_from_selector'] ?? false,
                'feed_type' => $validated['feed_type'] ?? $feed->feed_type,
            ]);

            // When switching to Append, re-order items by addition recency
            if (($validated['feed_type'] ?? null) === 'append' && $wasStatic) {
                $items = $feed->items()->reorder()->orderBy('created_at', 'desc')->get();
                foreach ($items as $index => $item) {
                    $item->update(['sequence' => $index]);
                }
            }

            if (isset($validated['items'])) {
                $feedItemOrdering->sync($feed, $validated['items']);
            }
        });

        if (! isset($validated['items'])) {
            MediaFile::syncPublicStatusForUser($feed->user_id);
        }

        if (isset($validated['display_dates'])) {
            foreach ($validated['display_dates'] as $libraryItemId => $date) {
                $feed->items()
                    ->where('library_item_id', $libraryItemId)
                    ->update(['display_date' => $date]);
            }
        }

        // Clear RSS cache when feed is updated
        Cache::forget("rss.{$feed->id}");

        return redirect()->route('feeds.edit', $feed)->with('success', 'Feed updated successfully!');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Feed $feed)
    {
        Gate::authorize('delete', $feed);

        $userId = $feed->user_id;

        // Clear RSS cache before deleting
        Cache::forget("rss.{$feed->id}");

        $feed->delete();

        MediaFile::syncPublicStatusForUser($userId);

        if (request()->expectsJson()) {
            return response()->json(null, 204);
        }

        return redirect()->route('dashboard')->with('success', 'Feed deleted successfully!');
    }

    private function generateUniqueSlug(string $title): string
    {
        $slug = Str::slug($title);
        $originalSlug = $slug;
        $count = 1;

        $query = Auth::user()->feeds()->where('slug', $slug);

        while ($query->exists()) {
            $slug = $originalSlug.'-'.$count;
            $count++;

            $query = Auth::user()->feeds()->where('slug', $slug);
        }

        return $slug;
    }
}
