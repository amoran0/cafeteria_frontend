import { GrupoCarta } from '../models/producto';
import { ParametrosConsulta } from '../services/servicio-api';
import { categoriasDelGrupo } from './presentacion';

export interface FiltrosCarta {
  texto: string;
  grupo: string;
  estado: string;
  precioMaximo: number;
  alergenosExcluidos: string[];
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
    precioMaximo: filtros.precioMaximo,
    sinAlergenoId: filtros.alergenosExcluidos
      .map((nombre) => catalogo.idAlergenoPorNombre.get(nombre))
      .filter((id): id is string => !!id),
    page: pagina,
    size: tamanoPagina,
  };
}
