// Campo para escribir o cambiar el nombre del ranking (lo usa la pantalla del ranking).
import './ranking.css';
import { boton, parrafo } from '../pantallas/comun';
import { guardarNombre, nombreJugador, nombreValido } from './jugador';

/** Campo de nombre con su aviso de error; lo usan la bienvenida y el ranking. */
export function campoNombre(alGuardar: (nombre: string) => void, textoBoton = 'Guardar'): HTMLElement {
  const formulario = document.createElement('form');
  formulario.className = 'campo-nombre';
  formulario.noValidate = true;
  const entrada = document.createElement('input');
  entrada.type = 'text';
  entrada.name = 'nombre';
  entrada.maxLength = 16;
  entrada.setAttribute('autocomplete', 'nickname');
  entrada.placeholder = 'Tu nombre';
  entrada.setAttribute('aria-label', 'Tu nombre para el ranking');
  entrada.value = nombreJugador() ?? '';
  const aviso = parrafo('', 'campo-aviso');
  aviso.setAttribute('role', 'alert');
  const enviar = boton(textoBoton, () => undefined, 'boton-principal');
  enviar.type = 'submit';
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const nombre = nombreValido(entrada.value);
    if (!nombre) {
      aviso.textContent = 'Usa de 2 a 16 letras o números.';
      entrada.focus();
      return;
    }
    guardarNombre(nombre);
    alGuardar(nombre);
  });
  formulario.append(entrada, enviar, aviso);
  return formulario;
}
