//go:build windows

package main

import "syscall"

// La consola de Windows por defecto no muestra bien los acentos: se pasa a UTF-8.
func init() {
	k := syscall.NewLazyDLL("kernel32.dll")
	k.NewProc("SetConsoleOutputCP").Call(65001)
	k.NewProc("SetConsoleCP").Call(65001)
}
