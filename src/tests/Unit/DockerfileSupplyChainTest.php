<?php

use PHPUnit\Framework\Assert;

test('external Docker images are pinned by digest', function () {
    $repositoryRoot = getenv('REPOSITORY_ROOT') ?: dirname(__DIR__, 3);
    $dockerfile = file_get_contents($repositoryRoot.'/Dockerfile');
    $compose = file_get_contents($repositoryRoot.'/docker-compose.yml');

    Assert::assertStringContainsString('php:8.4-fpm-alpine@sha256:79111088ee21accdd4e28b7875cfeebc8d944e9c2a79857d1332fb0adc2d3856', $dockerfile);
    Assert::assertStringContainsString('composer:2@sha256:5b2137f112f939a92788ceb5e55f54859d9dbf467a44037cf7760bdda949f365', $dockerfile);
    Assert::assertStringContainsString('node:24-alpine@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f', $dockerfile);
    Assert::assertStringContainsString('alpine:3.20@sha256:d9e853e87e55526f6b2917df91a2115c36dd7c696a35be12163d44e6e2a4b6bc', $dockerfile);
    Assert::assertStringContainsString('nginx:1.31-alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8', $dockerfile);
    Assert::assertStringContainsString('nginx:1.31-alpine@sha256:25a0ee122bb000ec1286aa01f6dd34c8e01fb1a2c730e723398c513093cdc2c8', $compose);
});
