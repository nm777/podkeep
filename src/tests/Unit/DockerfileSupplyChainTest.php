<?php

use PHPUnit\Framework\Assert;

test('external Docker images are pinned by digest', function () {
    $repositoryRoot = getenv('REPOSITORY_ROOT') ?: dirname(__DIR__, 3);
    $dockerfile = file_get_contents($repositoryRoot.'/Dockerfile');
    $compose = file_get_contents($repositoryRoot.'/docker-compose.yml');

    Assert::assertStringContainsString('php:8.4-fpm-alpine@sha256:d17ceb771c11fd5d5afa8c5a520224a0dc21fa9ed86800e5d7d0b5dd53305a8f', $dockerfile);
    Assert::assertStringContainsString('composer:2@sha256:d301f89c4b4af25be5c735b80cac42e3caaa06c638006b10fa81ab39c4d92646', $dockerfile);
    Assert::assertStringContainsString('node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f', $dockerfile);
    Assert::assertStringContainsString('alpine:3.20@sha256:d9e853e87e55526f6b2917df91a2115c36dd7c696a35be12163d44e6e2a4b6bc', $dockerfile);
    Assert::assertStringContainsString('nginx:1.31-alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8', $dockerfile);
    Assert::assertStringContainsString('nginx:1.31-alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8', $compose);
});
