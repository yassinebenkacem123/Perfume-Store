package com.app.server.exception;

public class DuplicateResourceException extends RuntimeException {

    public DuplicateResourceException(String resource, String name) {
        super(resource + " named '" + name + "' already exists");
    }
}
