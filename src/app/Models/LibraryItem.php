<?php

namespace App\Models;

use App\Enums\MediaType;
use App\Enums\ProcessingStatusType;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * @property ProcessingStatusType|null $processing_status
 * @property Carbon|null $published_at
 */
class LibraryItem extends Model
{
    use HasFactory;

    protected static function booted(): void
    {
        static::created(function (LibraryItem $libraryItem): void {
            if ($libraryItem->media_file_id) {
                MediaFile::syncPublicStatusForUser($libraryItem->user_id);
            }
        });

        static::updated(function (LibraryItem $libraryItem): void {
            if (! $libraryItem->wasChanged(['media_file_id', 'title', 'description'])) {
                return;
            }

            $libraryItem->forgetRssCache();

            if ($libraryItem->wasChanged('media_file_id')) {
                MediaFile::syncPublicStatusForUser($libraryItem->user_id);
            }
        });

        static::deleting(function (LibraryItem $libraryItem): void {
            $libraryItem->forgetRssCache();

            if ($libraryItem->temp_file_path) {
                Storage::disk('media')->delete($libraryItem->temp_file_path);
            }
        });

        static::deleted(function (LibraryItem $libraryItem): void {
            MediaFile::syncPublicStatusForUser($libraryItem->user_id);
        });
    }

    public function forgetRssCache(): void
    {
        $this->feedItems()->pluck('feed_id')->each(
            fn (int $feedId) => Cache::forget("rss.{$feedId}")
        );
    }

    protected $fillable = [
        'user_id',
        'media_file_id',
        'title',
        'description',
        'source_type',
        'media_type',
        'auto_generate_chapters',
        'source_url',
        'published_at',
        'is_duplicate',
        'duplicate_detected_at',
        'processing_status',
        'processing_started_at',
        'processing_completed_at',
        'processing_error',
        'temp_file_path',
    ];

    protected $attributes = [
        'media_type' => 'audio',
    ];

    protected function casts(): array
    {
        return [
            'is_duplicate' => 'boolean',
            'duplicate_detected_at' => 'datetime',
            'published_at' => 'date',
            'processing_started_at' => 'datetime',
            'processing_completed_at' => 'datetime',
            'processing_status' => ProcessingStatusType::class,
            'media_type' => MediaType::class,
            'auto_generate_chapters' => 'boolean',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<MediaFile, $this>
     */
    public function mediaFile(): BelongsTo
    {
        return $this->belongsTo(MediaFile::class);
    }

    /**
     * Link this item to an existing media file while preventing a concurrent
     * redownload from treating that file as unshared.
     *
     * @param  array<string, mixed>  $attributes
     */
    public function linkMediaFile(MediaFile $mediaFile, array $attributes = []): void
    {
        DB::transaction(function () use ($mediaFile, $attributes): void {
            MediaFile::query()->lockForUpdate()->findOrFail($mediaFile->id);

            $this->update(['media_file_id' => $mediaFile->id, ...$attributes]);
        });
    }

    /**
     * Find a library item by source URL and user id
     */
    public static function findBySourceUrlForUser(string $sourceUrl, int $userId): ?static
    {
        $query = static::where('source_url', $sourceUrl)->where('user_id', $userId);

        return $query->first();
    }

    /**
     * Find a non-failed, non-duplicate item for a user's URL.
     */
    public static function findActiveBySourceUrlForUser(string $sourceUrl, int $userId): ?self
    {
        $query = static::where('source_url', $sourceUrl)
            ->where('user_id', $userId)
            ->where('is_duplicate', false)
            ->where('processing_status', '!=', ProcessingStatusType::FAILED);

        return $query->first();
    }

    /**
     * Find a library item by media file hash for a specific user.
     */
    public static function findByHashForUser(string $fileHash, int $userId): ?static
    {
        return static::whereHas('mediaFile', function ($query) use ($fileHash) {
            $query->where('file_hash', $fileHash);
        })->where('user_id', $userId)->first();
    }

    public function isProcessing(): bool
    {
        return $this->processing_status?->isProcessing() ?? false;
    }

    public function isPending(): bool
    {
        return $this->processing_status?->isPending() ?? false;
    }

    public function hasCompleted(): bool
    {
        return $this->processing_status?->hasCompleted() ?? false;
    }

    public function hasFailed(): bool
    {
        return $this->processing_status?->hasFailed() ?? false;
    }

    public function getProcessingStatusTextAttribute(): string
    {
        return $this->processing_status?->getDisplayName() ?? 'Unknown';
    }

    /**
     * @return HasMany<FeedItem, $this>
     */
    public function feedItems(): HasMany
    {
        return $this->hasMany(FeedItem::class);
    }

    public function feeds()
    {
        return $this->belongsToMany(Feed::class, 'feed_items')
            ->inDisplayOrder()
            ->withPivot('sequence')
            ->withTimestamps();
    }
}
