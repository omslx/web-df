FROM ubuntu:latest
LABEL authors="mslx"

ENTRYPOINT ["top", "-b"]