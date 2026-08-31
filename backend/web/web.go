// Package web embeds the built React SPA so the Go binary can serve the
// frontend and the API from a single process (ideal for small deployments).
//
// The Docker build overwrites dist/ with the real `vite build` output before
// compiling. The committed placeholder keeps `go build` working locally when
// the frontend has not been built.
package web

import (
	"embed"
	"io/fs"
	"net/http"
	"strings"
)

//go:embed all:dist
var assets embed.FS

// Handler returns an http.Handler that serves the embedded SPA. Real files are
// served directly; any unknown path falls back to index.html so client-side
// routing (react-router) works on deep links / refresh.
func Handler() http.Handler {
	distFS, err := fs.Sub(assets, "dist")
	if err != nil {
		panic(err)
	}

	fileServer := http.FileServer(http.FS(distFS))

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		p := strings.TrimPrefix(r.URL.Path, "/")
		if p == "" {
			p = "index.html"
		}

		if _, statErr := fs.Stat(distFS, p); statErr != nil {
			// Not a real asset -> SPA route. Serve index.html.
			index, readErr := fs.ReadFile(distFS, "index.html")
			if readErr != nil {
				http.Error(w, "frontend not built", http.StatusNotFound)
				return
			}
			w.Header().Set("Content-Type", "text/html; charset=utf-8")
			w.Write(index)
			return
		}

		// Long-cache the content-hashed build assets; index.html stays fresh.
		if strings.HasPrefix(p, "assets/") {
			w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		}
		fileServer.ServeHTTP(w, r)
	})
}
