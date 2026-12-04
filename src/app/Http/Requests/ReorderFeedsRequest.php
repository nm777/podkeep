<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ReorderFeedsRequest extends FormRequest
{
    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'feed_ids' => ['required', 'array', 'list'],
            'feed_ids.*' => ['required', 'integer', 'distinct'],
        ];
    }
}
