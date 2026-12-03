import { GrupoCarta } from '../models/producto';
import { ParametrosConsulta } from '../services/servicio-api';
import { categoriasDelGrupo } from './presentacion';

export interface FiltrosCarta {
  texto: string;
  grupo: string;
  estado: string;
  /** `null` = cualquier precio: no se envía el parámetro. */
  precioMaximo: number | null;
  /** RF-02 solo permite excluir un alérgeno. */
  alergenoExcluido: string;
}

export interface CatalogoFiltros {
  idsCategorias: string[];
  idAlergenoPorNombre: Map<string, string>;
}

/** Filtros de la carta → parámetros de `GET /productos`. */
export function parametrosDeFiltrosCarta(
  filtros: FiltrosCarta,
  pagina: number,
  tamanoPagina: number,
  catalogo: CatalogoFiltros,
): ParametrosConsulta {
  return {
    nombre: filtros.texto.trim() || undefined,
    categoriaId:
      filtros.grupo === 'todos'
        ? undefined
        : categoriasDelGrupo(filtros.grupo as GrupoCarta, catalogo.idsCategorias),
    disponible: filtros.estado === 'todos' ? undefined : filtros.estado === 'disponible',
    precioMaximo: filtros.precioMaximo ?? undefined,
    sinAlergenoId: catalogo.idAlergenoPorNombre.get(filtros.alergenoExcluido),
    page: pagina,
    size: tamanoPagina,
  };
}
