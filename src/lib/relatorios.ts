import "server-only";
import { q } from "./db";
import { issues } from "./checks";

/** O que pode ser baixado. Só colunas escolhidas à mão: nenhum token ou valor de variável sai daqui. */
export const RELATORIOS: Record<string, { nome: string; texto: string; ler: () => Promise<Record<string, unknown>[]> }> = {
  widgets: { nome: "Widgets do Turnstile", texto: "Conta, modo, hostnames e o resultado do teste do segredo.", ler: () => q(`select w.name widget, a.name conta, w.sitekey chave_de_site, w.mode modo, w.domains hostnames, w.secret_check segredo, w.secret_check_at testado_em, w.modified_on alterado_em from widgets w join cf_accounts a on a.id=w.account_id order by 2,1`) },
  dominios: { nome: "Domínios", texto: "Situação, plano, servidores de nome e quantos registros cada um tem.", ler: () => q(`select z.name dominio, a.name conta, z.status situacao, z.paused pausado, z.plan plano, z.name_servers servidores, (select count(*)::int from dns_records r where r.zone_id=z.id) registros, z.created_on criado_em from zones z join cf_accounts a on a.id=z.account_id order by 1`) },
  dns: { nome: "Registros DNS", texto: "Todos os registros de todos os domínios. Serve de cópia de segurança.", ler: () => q(`select z.name dominio, r.rtype tipo, r.name nome, r.content conteudo, r.proxied proxy, r.ttl, r.priority prioridade, r.comment comentario, r.modified_on alterado_em from dns_records r join zones z on z.id=r.zone_id order by 1,2,3`) },
  aplicacoes: { nome: "Aplicações", texto: "Projetos do Pages e Workers, com a conta e a data.", ler: () => q(`select 'Pages' tipo, p.name nome, a.name conta, p.domains enderecos, p.repo repositorio, (p.last_deploy->>'created_on')::timestamptz alterado_em from pages_projects p join cf_accounts a on a.id=p.account_id union all select 'Worker', w.id, a.name, null, null, w.modified_on from workers w join cf_accounts a on a.id=w.account_id order by 1,2`) },
  tuneis: { nome: "Túneis", texto: "Estado, conexões e desde quando cada um está ligado.", ler: () => q(`select t.name tunel, a.name conta, t.status estado, t.connections conexoes, t.conns_active_at conectado_desde, t.created_on criado_em from tunnels t join cf_accounts a on a.id=t.account_id order by 1`) },
  pendencias: { nome: "Pendências", texto: "A lista de hoje, com o nível e a explicação.", ler: async () => (await issues()).map((i) => ({ nivel: { bad: "grave", warn: "aviso", info: "nota" }[i.level], tipo: i.kind, titulo: i.title, detalhe: i.detail })) },
};
