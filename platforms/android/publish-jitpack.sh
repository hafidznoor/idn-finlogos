#!/bin/sh
set -eu

# JitPack supplies a tag, commit or snapshot as VERSION. Normalize the
# release tag prefix so v2.6.1 produces the Maven coordinate 2.6.1.
exec ./gradlew :library:publishToMavenLocal -PjitpackBuild "-PVERSION_NAME=${VERSION#v}"
