// NeumoSpace — autoevaluación de opción múltiple
// 10 preguntas al azar de un banco de 70 (5 de estructuras y 5 de enfermedades); cada una vale 2 puntos (nota sobre 20).
// La nota se guarda en Supabase (tabla public.evaluaciones) con el detalle de cada respuesta.
import { exigirSesion, obtenerCliente, obtenerUsuario, alCambiarSesion, escapar, CONFIGURADO } from './auth.js';

const $ = (s) => document.querySelector(s);
const TOTAL = 10;
const NOMBRES = {
  pulmon_derecho: 'Pulmón derecho', pulmon_izquierdo: 'Pulmón izquierdo',
  traquea: 'Tráquea y bronquios', laringe: 'Laringe e hioides', glandula_tiroides: 'Glándula tiroides',
  // Enfermedades
  cancer: 'Cáncer de pulmón', tuberculosis: 'Tuberculosis', epoc: 'EPOC', tabaco: 'Daño por tabaco',
  neumonia: 'Neumonía', asma: 'Asma',
};
const ESTRUCTURAS = ['pulmon_derecho', 'pulmon_izquierdo', 'traquea', 'laringe', 'glandula_tiroides'];
const esEstructura = (t) => ESTRUCTURAS.includes(t);

// c = índice de la opción correcta (antes de mezclar); exp = explicación que se muestra al responder
const BANCO = [
  // Pulmón derecho
  { id: 'pd1', parte: 'pulmon_derecho', p: '¿Cuántos lóbulos tiene el pulmón derecho?', o: ['3', '2', '4', '5'], c: 0,
    exp: 'Tiene tres lóbulos: superior, medio e inferior.' },
  { id: 'pd2', parte: 'pulmon_derecho', p: '¿Qué fisuras dividen al pulmón derecho en lóbulos?', o: ['La horizontal y la oblicua', 'Solo la oblicua', 'La horizontal y la vertical', 'La cardíaca y la oblicua'], c: 0,
    exp: 'La fisura oblicua separa el lóbulo inferior y la horizontal separa el superior del medio.' },
  { id: 'pd3', parte: 'pulmon_derecho', p: 'Comparado con el izquierdo, el pulmón derecho es…', o: ['Más ancho y más corto', 'Más estrecho y más largo', 'Exactamente del mismo tamaño', 'Más pequeño en todas sus medidas'], c: 0,
    exp: 'Es más ancho y corto porque la cúpula derecha del diafragma está más alta por el hígado.' },
  { id: 'pd4', parte: 'pulmon_derecho', p: 'A través del diafragma, la base del pulmón derecho se relaciona con…', o: ['El hígado', 'El bazo', 'El estómago', 'El páncreas'], c: 0,
    exp: 'La base descansa sobre la cúpula derecha del diafragma, por encima del hígado.' },
  { id: 'pd5', parte: 'pulmon_derecho', p: '¿Cuántos segmentos broncopulmonares tiene habitualmente el pulmón derecho?', o: ['10', '8', '5', '12'], c: 0,
    exp: 'El pulmón derecho tiene 10 segmentos broncopulmonares.' },
  // Pulmón izquierdo
  { id: 'pi1', parte: 'pulmon_izquierdo', p: '¿Cuántos lóbulos tiene el pulmón izquierdo?', o: ['2', '3', '4', '1'], c: 0,
    exp: 'Tiene dos lóbulos, superior e inferior, separados por la fisura oblicua.' },
  { id: 'pi2', parte: 'pulmon_izquierdo', p: '¿Qué porción del lóbulo superior izquierdo equivale al lóbulo medio derecho?', o: ['La língula', 'La carina', 'El hilio', 'El ápice'], c: 0,
    exp: 'La língula es una lengüeta del lóbulo superior izquierdo, equivalente al lóbulo medio derecho.' },
  { id: 'pi3', parte: 'pulmon_izquierdo', p: '¿Por qué el pulmón izquierdo es más estrecho que el derecho?', o: ['Deja espacio al corazón (escotadura cardíaca)', 'Por la presión del hígado', 'Porque la tráquea se desvía a la izquierda', 'Porque tiene menos alvéolos funcionales'], c: 0,
    exp: 'Su borde anterior presenta la escotadura cardíaca, donde se aloja el corazón.' },
  { id: 'pi4', parte: 'pulmon_izquierdo', p: '¿Qué fisura divide al pulmón izquierdo?', o: ['Oblicua', 'Horizontal', 'Transversa', 'No tiene fisuras'], c: 0,
    exp: 'Solo la fisura oblicua, que separa los lóbulos superior e inferior.' },
  { id: 'pi5', parte: 'pulmon_izquierdo', p: 'A través del diafragma, la base del pulmón izquierdo se relaciona con…', o: ['El bazo y el estómago', 'El hígado', 'La vesícula biliar', 'El riñón derecho'], c: 0,
    exp: 'Se apoya en la cúpula izquierda del diafragma, en relación con el bazo y el estómago.' },
  // Tráquea y bronquios
  { id: 'tr1', parte: 'traquea', p: '¿Qué forma tienen los cartílagos de la tráquea?', o: ['De C, abiertos por detrás', 'Anillos completos', 'Placas irregulares', 'De U, abiertos por delante'], c: 0,
    exp: 'Son 16–20 cartílagos en forma de C; la parte posterior la cierra el músculo traqueal.' },
  { id: 'tr2', parte: 'traquea', p: '¿Aproximadamente a qué nivel vertebral se bifurca la tráquea?', o: ['T4–T5', 'C6', 'T10', 'L1'], c: 0,
    exp: 'La tráquea va de C6 a T4–T5, donde se divide en los bronquios principales.' },
  { id: 'tr3', parte: 'traquea', p: '¿Cómo se llama la cresta interna donde la tráquea se divide en dos bronquios?', o: ['Carina', 'Glotis', 'Língula', 'Hilio'], c: 0,
    exp: 'La carina es la cresta cartilaginosa de la bifurcación traqueal.' },
  { id: 'tr4', parte: 'traquea', p: '¿Qué bronquio principal es más corto, ancho y vertical?', o: ['El derecho', 'El izquierdo', 'Ambos son iguales', 'Depende de la respiración'], c: 0,
    exp: 'Es el derecho; por eso los cuerpos extraños aspirados suelen ir hacia ese lado.' },
  { id: 'tr5', parte: 'traquea', p: '¿Qué órgano está inmediatamente detrás de la tráquea?', o: ['El esófago', 'La glándula tiroides', 'El timo', 'La aorta ascendente'], c: 0,
    exp: 'La tráquea se ubica por delante del esófago.' },
  { id: 'tr6', parte: 'traquea', p: '¿Dónde comienza la tráquea?', o: ['Debajo de la laringe, a nivel de C6', 'En el hueso hioides (C3)', 'En la carina (T4)', 'En el diafragma'], c: 0,
    exp: 'Comienza a la altura de C6, a continuación de la laringe.' },
  // Laringe e hioides
  { id: 'la1', parte: 'laringe', p: 'Además de conducir el aire, ¿qué función cumple la laringe?', o: ['Producir la voz', 'Intercambiar gases', 'Producir hormonas tiroideas', 'Iniciar la digestión'], c: 0,
    exp: 'Contiene las cuerdas vocales, responsables de la voz, y protege la vía aérea al tragar.' },
  { id: 'la2', parte: 'laringe', p: '¿Cuántos cartílagos forman la laringe?', o: ['9', '3', '5', '16'], c: 0,
    exp: 'Nueve: tres impares (tiroides, cricoides y epiglotis) y tres pares.' },
  { id: 'la3', parte: 'laringe', p: '¿Qué cartílago cubre la entrada de la laringe al tragar?', o: ['La epiglotis', 'El cricoides', 'El tiroides', 'El aritenoides'], c: 0,
    exp: 'La epiglotis se inclina sobre la entrada laríngea para que el alimento pase al esófago.' },
  { id: 'la4', parte: 'laringe', p: '¿Qué membrana une la laringe con el hueso hioides?', o: ['La membrana tirohioidea', 'La membrana cricotiroidea', 'La pleura', 'El ligamento cricotraqueal'], c: 0,
    exp: 'La membrana tirohioidea suspende la laringe del hueso hioides.' },
  { id: 'la5', parte: 'laringe', p: '¿Entre qué vértebras se ubica la laringe?', o: ['C3 y C6', 'T1 y T4', 'C1 y C2', 'T4 y T5'], c: 0,
    exp: 'Está en la parte anterior del cuello, entre C3 y C6.' },
  // Glándula tiroides
  { id: 'ti1', parte: 'glandula_tiroides', p: '¿Qué hormonas produce la glándula tiroides?', o: ['T3 y T4', 'Insulina y glucagón', 'Cortisol y aldosterona', 'Adrenalina'], c: 0,
    exp: 'Produce las hormonas tiroideas T3 y T4, que regulan el metabolismo.' },
  { id: 'ti2', parte: 'glandula_tiroides', p: '¿Cómo se llama la porción que une los dos lóbulos de la tiroides?', o: ['Istmo', 'Carina', 'Língula', 'Hilio'], c: 0,
    exp: 'El istmo une ambos lóbulos y cruza por delante de la tráquea.' },
  { id: 'ti3', parte: 'glandula_tiroides', p: '¿Por delante de qué anillos traqueales pasa el istmo de la tiroides?', o: ['Del 2.º al 4.º', 'Del 8.º al 10.º', 'Del cartílago cricoides', 'De la carina'], c: 0,
    exp: 'El istmo cruza por delante de los anillos traqueales 2.º a 4.º.' },
  // Generales
  { id: 'ge1', parte: 'pulmon_derecho', p: '¿Por dónde entran el bronquio principal y los vasos a cada pulmón?', o: ['Por el hilio pulmonar', 'Por el ápice', 'Por la base', 'Por la fisura oblicua'], c: 0,
    exp: 'El hilio, en la cara medial, es la puerta de entrada de bronquios, vasos y nervios.' },
  { id: 'ge2', parte: 'pulmon_izquierdo', p: '¿Dónde ocurre el intercambio de oxígeno y dióxido de carbono?', o: ['En los alvéolos pulmonares', 'En la tráquea', 'En los bronquios principales', 'En la laringe'], c: 0,
    exp: 'El intercambio gaseoso se produce en los alvéolos, dentro del pulmón.' },
  // Enfermedades respiratorias (fuente: notas descriptivas de la OMS, 2026)
  { id: 'ca1', parte: 'cancer', p: '¿Cuál es la principal causa del cáncer de pulmón?', o: ['Fumar tabaco', 'La infección por neumococo', 'El asma mal controlada', 'La falta de vitaminas'], c: 0,
    exp: 'El tabaco es el principal factor de riesgo; también influyen el humo ajeno, la contaminación del aire y el radón.' },
  { id: 'ca2', parte: 'cancer', p: '¿Qué tipo de cáncer causa más muertes en el mundo?', o: ['El de pulmón', 'El de mama', 'El de próstata', 'El de estómago'], c: 0,
    exp: 'El cáncer de pulmón causó cerca de 1,8 millones de muertes en 2022, más que cualquier otro cáncer.' },
  { id: 'ca3', parte: 'cancer', p: '¿Cuál es el tipo más frecuente de cáncer de pulmón?', o: ['El de células no pequeñas', 'El de células pequeñas', 'El mesotelioma', 'El linfoma'], c: 0,
    exp: 'El de células no pequeñas representa alrededor del 85 % de los casos; el de células pequeñas es más agresivo.' },
  { id: 'tb1', parte: 'tuberculosis', p: '¿Qué causa la tuberculosis?', o: ['La bacteria Mycobacterium tuberculosis', 'El virus de la gripe', 'Un hongo del ambiente', 'El humo del tabaco'], c: 0,
    exp: 'Es una infección bacteriana que casi siempre afecta a los pulmones.' },
  { id: 'tb2', parte: 'tuberculosis', p: '¿Cómo se contagia la tuberculosis?', o: ['Por el aire, cuando un enfermo tose, estornuda o escupe', 'Por el agua contaminada', 'Por la picadura de mosquitos', 'Solo por transfusiones de sangre'], c: 0,
    exp: 'Se transmite por el aire; por eso es importante cubrirse al toser y tratar a los enfermos a tiempo.' },
  { id: 'tb3', parte: 'tuberculosis', p: '¿Cuánto dura el tratamiento habitual de la tuberculosis?', o: ['De 4 a 6 meses de antibióticos diarios', 'Una semana de antibióticos', 'Una sola inyección', 'No tiene tratamiento'], c: 0,
    exp: 'Se toman antibióticos todos los días durante 4 a 6 meses; dejarlos antes vuelve resistente a la bacteria.' },
  { id: 'tb4', parte: 'tuberculosis', p: '¿Qué vacuna protege a los niños de las formas graves de tuberculosis?', o: ['La BCG', 'La del neumococo', 'La triple viral', 'La del VPH'], c: 0,
    exp: 'La BCG se aplica a bebés y niños pequeños y evita las formas graves y las muertes por tuberculosis.' },
  { id: 'ep1', parte: 'epoc', p: '¿Qué dos enfermedades agrupa la EPOC?', o: ['Enfisema y bronquitis crónica', 'Asma y rinitis alérgica', 'Neumonía y tuberculosis', 'Cáncer y fibrosis'], c: 0,
    exp: 'La EPOC incluye el enfisema y la bronquitis crónica; reduce el paso del aire y dificulta respirar.' },
  { id: 'ep2', parte: 'epoc', p: 'En el enfisema se destruyen…', o: ['Las paredes de los alvéolos', 'Los anillos de la tráquea', 'Las cuerdas vocales', 'Los lóbulos de la tiroides'], c: 0,
    exp: 'Al romperse las paredes alveolares se forman espacios de aire agrandados y se pierde superficie para el intercambio de gases.' },
  { id: 'ep3', parte: 'epoc', p: '¿La EPOC tiene cura?', o: ['No, pero mejora al dejar de fumar y con tratamiento', 'Sí, con una semana de antibióticos', 'Sí, siempre con cirugía', 'Sí, se cura sola con el tiempo'], c: 0,
    exp: 'No se cura, pero dejar de fumar, evitar el aire contaminado, vacunarse y el tratamiento la mejoran.' },
  { id: 'fu1', parte: 'tabaco', p: 'En el pulmón de un fumador, ¿qué es la antracosis?', o: ['Depósitos negros de carbón en el tejido pulmonar', 'Una infección por bacterias', 'Un tumor en el bronquio', 'La inflamación de la laringe'], c: 0,
    exp: 'Son partículas de carbón del humo que se acumulan, sobre todo a lo largo de los tabiques entre lobulillos.' },
  { id: 'fu2', parte: 'tabaco', p: '¿En qué zona del pulmón son más frecuentes las bullas del enfisema del fumador?', o: ['En los lóbulos superiores', 'En los lóbulos inferiores', 'En la tráquea', 'En la laringe'], c: 0,
    exp: 'El enfisema centrolobulillar del fumador predomina en los lóbulos superiores. Puedes verlo en el modo «Pulmón de fumador».' },
  { id: 'ne1', parte: 'neumonia', p: 'En la neumonía, los alvéolos se llenan de…', o: ['Pus y líquido', 'Más aire de lo normal', 'Depósitos de carbón', 'Cartílago'], c: 0,
    exp: 'Por eso respirar duele y entra menos oxígeno.' },
  { id: 'ne2', parte: 'neumonia', p: '¿Cuál es la causa bacteriana más común de neumonía en los niños?', o: ['El neumococo (Streptococcus pneumoniae)', 'Mycobacterium tuberculosis', 'El virus del VIH', 'El polen'], c: 0,
    exp: 'El neumococo es la causa bacteriana más común; hay vacunas que lo previenen.' },
  { id: 'as1', parte: 'asma', p: '¿Qué ocurre en las vías respiratorias durante el asma?', o: ['Se inflaman y se estrechan', 'Se llenan de pus', 'Crecen células sin control', 'Se llenan de carbón'], c: 0,
    exp: 'La inflamación y el estrechamiento causan tos, silbidos, falta de aire y opresión en el pecho.' },
  { id: 'as2', parte: 'asma', p: '¿Qué medicamento controla la inflamación en el asma?', o: ['Los corticoides inhalados', 'Los antibióticos', 'La quimioterapia', 'La vacuna BCG'], c: 0,
    exp: 'Los corticoides inhalados reducen la inflamación; los broncodilatadores alivian las crisis.' },
  // ---- Más preguntas: pulmón de fumador
  { id: 'fu3', parte: 'tabaco', p: '¿Qué sustancia del humo tiñe de amarillo-marrón la tráquea y los bronquios del fumador?', o: ['El alquitrán', 'El oxígeno', 'El vapor de agua', 'El dióxido de carbono'], c: 0,
    exp: 'El alquitrán es una mezcla pegajosa que se deposita en las vías respiratorias; es la primera etapa que muestra el visor (5 %).' },
  { id: 'fu4', parte: 'tabaco', p: '¿Qué son las bullas que aparecen en el pulmón con enfisema?', o: ['Espacios de aire agrandados al romperse las paredes de los alvéolos', 'Tumores benignos de cartílago', 'Ganglios inflamados por una infección', 'Depósitos de calcio en los bronquios'], c: 0,
    exp: 'Al destruirse los tabiques entre alvéolos, varios se unen y forman bolsas de aire grandes que ya no intercambian bien los gases.' },
  { id: 'fu5', parte: 'tabaco', p: 'El enfisema del fumador se llama «centrolobulillar» porque…', o: ['Empieza en el centro de los lobulillos pulmonares', 'Solo afecta el lóbulo medio derecho', 'Aparece en el centro de la tráquea', 'Se debe a un virus llamado así'], c: 0,
    exp: 'El daño comienza alrededor de los bronquiolos, en el centro de cada lobulillo, y predomina en los lóbulos superiores.' },
  { id: 'fu6', parte: 'tabaco', p: '¿Se recuperan los alvéolos destruidos por el enfisema al dejar de fumar?', o: ['No, el daño es permanente, pero dejar de fumar frena su avance', 'Sí, en una semana', 'Sí, con antibióticos', 'Sí, si se hace ejercicio intenso'], c: 0,
    exp: 'Los alvéolos destruidos no se regeneran; por eso dejar de fumar cuanto antes es lo que más protege el pulmón.' },
  { id: 'fu7', parte: 'tabaco', p: '¿Qué sustancia del tabaco causa la adicción?', o: ['La nicotina', 'El alquitrán', 'El monóxido de carbono', 'El papel del cigarrillo'], c: 0,
    exp: 'La nicotina es la responsable de la dependencia; el alquitrán y otras sustancias son las que más dañan el pulmón.' },
  { id: 'fu8', parte: 'tabaco', p: '¿Qué gas del humo reduce el oxígeno que transporta la sangre?', o: ['El monóxido de carbono', 'El nitrógeno', 'El oxígeno', 'El helio'], c: 0,
    exp: 'El monóxido de carbono se une a la hemoglobina en lugar del oxígeno.' },
  { id: 'fu9', parte: 'tabaco', p: 'El humo daña los cilios de los bronquios. ¿Qué hacen normalmente los cilios?', o: ['Barren el moco y las partículas hacia afuera', 'Producen la voz', 'Intercambian oxígeno con la sangre', 'Fabrican hormonas'], c: 0,
    exp: 'Sin cilios que limpien, el moco se acumula: por eso el fumador tiene tos con flema y más infecciones.' },
  { id: 'fu10', parte: 'tabaco', p: '¿El humo de segunda mano (respirar el humo de otros) también daña los pulmones?', o: ['Sí, aumenta el riesgo de cáncer y enfermedades respiratorias', 'No, solo daña a quien fuma', 'Solo si se respira al aire libre', 'Solo afecta a los adultos mayores'], c: 0,
    exp: 'No existe un nivel seguro de exposición al humo ajeno; afecta especialmente a niños.' },
  { id: 'fu11', parte: 'tabaco', p: '¿En qué orden aparece el daño en el visor del pulmón de fumador?', o: ['Alquitrán → antracosis → enfisema', 'Enfisema → alquitrán → antracosis', 'Antracosis → enfisema → alquitrán', 'Todo aparece a la vez'], c: 0,
    exp: 'Primero el alquitrán tiñe las vías (5 %), luego se acumula carbón (antracosis, 30 %) y por último se destruyen alvéolos (enfisema, 65 %).' },
  // ---- Más preguntas: cáncer de pulmón
  { id: 'ca4', parte: 'cancer', p: '¿Cuál de estos es un síntoma de alarma del cáncer de pulmón?', o: ['Tos con sangre', 'Picazón en los ojos', 'Dolor de rodilla', 'Hipo ocasional'], c: 0,
    exp: 'También son señales la tos que no se va, el dolor en el pecho, la falta de aire y la pérdida de peso sin explicación.' },
  { id: 'ca5', parte: 'cancer', p: '¿Qué gas natural radiactivo, que puede acumularse en las casas, aumenta el riesgo de cáncer de pulmón?', o: ['El radón', 'El oxígeno', 'El nitrógeno', 'El vapor de agua'], c: 0,
    exp: 'Después del tabaco, el radón es una de las causas conocidas de cáncer de pulmón.' },
  { id: 'ca6', parte: 'cancer', p: '¿Por qué el cáncer de pulmón suele diagnosticarse tarde?', o: ['Porque al inicio casi no da síntomas', 'Porque no se ve en radiografías ni tomografías', 'Porque solo aparece en ancianos', 'Porque siempre empieza en la laringe'], c: 0,
    exp: 'En etapas tempranas suele ser silencioso; cuando aparecen síntomas, muchas veces ya está avanzado.' },
  { id: 'ca7', parte: 'cancer', p: '¿Qué tratamiento ayuda al propio sistema inmune a atacar el tumor?', o: ['La inmunoterapia', 'Los antibióticos', 'La vacuna BCG', 'Los broncodilatadores'], c: 0,
    exp: 'Junto con la cirugía, la radioterapia, la quimioterapia y la terapia dirigida, es uno de los tratamientos actuales.' },
  // ---- Más preguntas: tuberculosis
  { id: 'tb5', parte: 'tuberculosis', p: '¿Cuál es un grupo típico de síntomas de la tuberculosis pulmonar?', o: ['Tos prolongada, fiebre, sudores nocturnos y pérdida de peso', 'Picazón y estornudos solo en primavera', 'Dolor de muelas y mareos', 'Silbidos al respirar tras hacer ejercicio'], c: 0,
    exp: 'La tos que dura semanas, a veces con sangre, junto con fiebre, sudores nocturnos y adelgazamiento, debe evaluarse.' },
  { id: 'tb6', parte: 'tuberculosis', p: '¿Qué puede pasar si se abandona el tratamiento de la tuberculosis antes de tiempo?', o: ['La bacteria puede volverse resistente a los medicamentos', 'Nada, ya está curada', 'Se convierte en asma', 'Se vuelve una enfermedad hereditaria'], c: 0,
    exp: 'El abandono favorece la tuberculosis resistente, que es más difícil y largo de tratar.' },
  { id: 'tb7', parte: 'tuberculosis', p: '¿Qué órgano afecta con más frecuencia la tuberculosis?', o: ['Los pulmones', 'El hígado', 'La piel', 'Los riñones'], c: 0,
    exp: 'Suele afectar los pulmones, aunque también puede dañar otros órganos.' },
  // ---- Más preguntas: EPOC
  { id: 'ep4', parte: 'epoc', p: '¿Cuál es el síntoma principal de la EPOC?', o: ['Falta de aire que empeora con los años', 'Fiebre alta repentina', 'Dolor de cabeza', 'Sangrado nasal'], c: 0,
    exp: 'La falta de aire, la tos crónica y la flema empeoran lentamente, sobre todo al hacer esfuerzo.' },
  { id: 'ep5', parte: 'epoc', p: '¿Cuál es la medida más eficaz para frenar el avance de la EPOC?', o: ['Dejar de fumar', 'Tomar antibióticos todos los días', 'Dejar de hacer actividad física', 'Beber más café'], c: 0,
    exp: 'Dejar de fumar es lo que más frena la pérdida de función pulmonar.' },
  { id: 'ep6', parte: 'epoc', p: 'Además del tabaco, ¿qué otra causa importante tiene la EPOC?', o: ['Respirar humo de leña o carbón al cocinar en casa', 'Comer muchos dulces', 'Dormir poco', 'Usar el celular'], c: 0,
    exp: 'La contaminación del aire dentro de casa, el humo de combustibles y los polvos del trabajo también causan EPOC.' },
  { id: 'ep7', parte: 'epoc', p: '¿Qué caracteriza a la bronquitis crónica?', o: ['Bronquios inflamados con tos y flema persistentes', 'Alvéolos llenos de pus por una infección aguda', 'Un tumor en la tráquea', 'Cuerdas vocales paralizadas'], c: 0,
    exp: 'La inflamación crónica de los bronquios produce moco en exceso y tos con flema la mayor parte de los días.' },
  // ---- Más preguntas: neumonía
  { id: 'ne3', parte: 'neumonia', p: '¿Qué ayuda a prevenir la neumonía en los niños?', o: ['Las vacunas, la lactancia materna y una buena nutrición', 'Tomar antibióticos sin receta', 'Evitar beber agua', 'Abrigarse en exceso todo el año'], c: 0,
    exp: 'Las vacunas contra el neumococo, Hib, sarampión y tos ferina, junto con la lactancia y la nutrición, protegen a los niños.' },
  { id: 'ne4', parte: 'neumonia', p: '¿Con qué se trata la neumonía causada por bacterias?', o: ['Con antibióticos', 'Con quimioterapia', 'Con corticoides inhalados solamente', 'No tiene tratamiento'], c: 0,
    exp: 'La neumonía bacteriana se trata con antibióticos indicados por un médico.' },
  { id: 'ne5', parte: 'neumonia', p: '¿Qué microorganismos pueden causar neumonía?', o: ['Bacterias, virus u hongos', 'Solo virus', 'Solo hongos', 'Solo parásitos intestinales'], c: 0,
    exp: 'La neumonía puede ser bacteriana, viral o, con menos frecuencia, por hongos.' },
  { id: 'ne6', parte: 'neumonia', p: 'En un niño con neumonía, ¿qué señal de alarma se ve al respirar?', o: ['Respiración rápida o hundimiento del pecho', 'Respiración muy lenta y profunda', 'Ojos llorosos', 'Hipo continuo'], c: 0,
    exp: 'La respiración rápida y el tiraje (el pecho se hunde al inhalar) indican que necesita atención médica.' },
  // ---- Más preguntas: asma
  { id: 'as3', parte: 'asma', p: '¿Cuál de estos puede desencadenar una crisis de asma?', o: ['Polvo, polen, humo o aire frío', 'Beber agua', 'Dormir bien', 'Comer fruta'], c: 0,
    exp: 'Los alérgenos, el humo del tabaco, la contaminación, el aire frío y el ejercicio pueden desencadenar crisis.' },
  { id: 'as4', parte: 'asma', p: '¿Cómo se llama el silbido al respirar típico del asma?', o: ['Sibilancias', 'Estertores', 'Hipo', 'Ronquido'], c: 0,
    exp: 'Las sibilancias se producen por el paso del aire por vías respiratorias estrechas.' },
  { id: 'as5', parte: 'asma', p: '¿El asma es contagiosa?', o: ['No, no se contagia', 'Sí, por el aire', 'Sí, por contacto con la piel', 'Sí, por compartir alimentos'], c: 0,
    exp: 'El asma es una enfermedad crónica no transmisible; no se contagia.' },
  { id: 'as6', parte: 'asma', p: '¿Qué hace un inhalador broncodilatador «de rescate»?', o: ['Abre rápido las vías respiratorias durante una crisis', 'Cura el asma para siempre', 'Mata las bacterias del pulmón', 'Sustituye a la vacuna'], c: 0,
    exp: 'Relaja los músculos de los bronquios y alivia la crisis; los corticoides inhalados controlan la inflamación a largo plazo.' },
];

// ------------------------------------------------------------------ Estado del intento
let preguntas = [], actual = 0, respuestas = [], inicio = 0, ultimoGuardado = null;

function mezclar(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// Elige 10 preguntas: 5 de estructuras y 5 de enfermedades (siempre al menos 1 del pulmón de fumador),
// rotando por temas para no repetir uno antes de cubrir los demás
function tomarDe(temas, n, primero) {
  const porParte = {};
  mezclar(BANCO.filter(q => temas.includes(q.parte))).forEach(q => (porParte[q.parte] ||= []).push(q));
  const elegidas = [];
  while (elegidas.length < n) {
    let agrego = false;
    let orden = mezclar(Object.keys(porParte));
    if (primero && porParte[primero]) orden = [primero, ...orden.filter(t => t !== primero)];
    for (const parte of orden) {
      const q = porParte[parte].pop();
      if (q) { elegidas.push(q); agrego = true; }
      if (elegidas.length === n) break;
    }
    if (!agrego) break;
  }
  return elegidas;
}
function elegirPreguntas() {
  const enfermedades = Object.keys(NOMBRES).filter(t => !esEstructura(t));
  const elegidas = [...tomarDe(ESTRUCTURAS, TOTAL / 2), ...tomarDe(enfermedades, TOTAL / 2, 'tabaco')];
  return mezclar(elegidas).map(q => {
    const orden = mezclar(q.o.map((t, i) => i));
    return { ...q, opciones: orden.map(i => q.o[i]), correcta: orden.indexOf(q.c) };
  });
}

export async function iniciarEvaluacion() {
  const u = await exigirSesion('Inicia sesión o crea tu cuenta para rendir la autoevaluación y guardar tu nota.', 'evaluar');
  if (!u) return;
  preguntas = elegirPreguntas(); actual = 0; respuestas = []; inicio = Date.now(); ultimoGuardado = null;
  abrirModal();
  pintarPregunta();
}

function abrirModal() { $('#modal-quiz').classList.add('abierto'); document.body.classList.add('modal-abierto'); }
function cerrarModal() {
  $('#modal-quiz').classList.remove('abierto');
  if (!document.querySelector('.modal.abierto')) document.body.classList.remove('modal-abierto');
}

function pintarPregunta() {
  const q = preguntas[actual];
  $('#quiz-cuerpo').innerHTML = `
    <div class="quiz-top">
      <span class="quiz-n">Pregunta ${actual + 1} <em>de ${TOTAL}</em></span>
      <span class="quiz-tag">${NOMBRES[q.parte]}</span>
    </div>
    <div class="quiz-barra"><i style="width:${actual / TOTAL * 100}%"></i></div>
    <h3 class="quiz-p">${escapar(q.p)}</h3>
    <div class="quiz-ops" role="radiogroup">
      ${q.opciones.map((t, i) => `<button class="quiz-op" data-op="${i}" role="radio" aria-checked="false"><b>${'ABCD'[i]}</b><span>${escapar(t)}</span></button>`).join('')}
    </div>
    <div class="quiz-exp" id="quiz-exp" hidden></div>
    <div class="quiz-pie">
      <small>Si cierras ahora, este intento no se guarda.</small>
      <button class="btn-roja quiz-sig" id="quiz-sig" disabled>${actual === TOTAL - 1 ? 'Ver mi nota' : 'Siguiente'}</button>
    </div>`;
  $('#quiz-cuerpo').querySelectorAll('.quiz-op').forEach(b => b.onclick = () => responder(+b.dataset.op));
  $('#quiz-sig').onclick = () => { actual++; actual < TOTAL ? pintarPregunta() : terminar(); };
}

function responder(i) {
  const q = preguntas[actual];
  if (respuestas[actual]) return;
  const acierto = i === q.correcta;
  respuestas[actual] = { id: q.id, parte: q.parte, pregunta: q.p, elegida: q.opciones[i], correcta: q.opciones[q.correcta], acierto };
  $('#quiz-cuerpo').querySelectorAll('.quiz-op').forEach((b, k) => {
    b.disabled = true;
    if (k === q.correcta) b.classList.add('bien');
    if (k === i) { b.setAttribute('aria-checked', 'true'); if (!acierto) b.classList.add('mal'); }
  });
  const exp = $('#quiz-exp');
  exp.hidden = false; exp.className = 'quiz-exp ' + (acierto ? 'bien' : 'mal');
  exp.innerHTML = `<b>${acierto ? '¡Correcto!' : 'Incorrecto.'}</b> ${escapar(q.exp)}`;
  $('#quiz-cuerpo .quiz-barra i').style.width = ((actual + 1) / TOTAL * 100) + '%';
  const sig = $('#quiz-sig'); sig.disabled = false; sig.focus({ preventScroll: true });
}

function terminar() {
  const correctas = respuestas.filter(r => r.acierto).length;
  const nota = Math.round(correctas / TOTAL * 20 * 10) / 10;
  const seg = Math.round((Date.now() - inicio) / 1000);
  const falladas = respuestas.filter(r => !r.acierto);
  const repasar = [...new Set(falladas.map(r => r.parte))];
  const [titulo, frase] = nota >= 18 ? ['¡Excelente!', 'Dominas el sistema respiratorio y sus enfermedades.']
    : nota >= 14 ? ['¡Muy bien!', 'Buen nivel; repasa los detalles que fallaste.']
    : nota >= 11 ? ['Aprobado', 'Vas por buen camino, pero conviene repasar algunos temas.']
    : ['Sigue practicando', 'Repasa los temas que fallaste y vuelve a intentarlo.'];
  $('#quiz-cuerpo').innerHTML = `
    <div class="quiz-final">
      <div class="nota-circulo ${nota >= 11 ? 'aprobado' : 'desaprobado'}" style="--p:${nota / 20 * 100}%"><b>${String(nota).replace('.', ',')}</b><span>/ 20</span></div>
      <h3>${titulo}</h3>
      <p>${frase}</p>
      <div class="quiz-datos"><span><b>${correctas}</b> correctas</span><span><b>${TOTAL - correctas}</b> incorrectas</span><span><b>${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}</b> min</span></div>
      <div class="quiz-guardado" id="quiz-guardado">Guardando tu nota…</div>
    </div>
    ${falladas.length ? `<div class="quiz-repaso"><h4>Para repasar</h4>
      ${falladas.map(r => `<div class="repaso-item"><p>${escapar(r.pregunta)}</p><span class="mal">Tu respuesta: ${escapar(r.elegida)}</span><span class="bien">Correcta: ${escapar(r.correcta)}</span></div>`).join('')}
      <div class="repaso-ver">${repasar.map(botonRepaso).join('')}</div></div>` : ''}
    <div class="quiz-pie fin">
      <button class="btn-linea" data-cerrar-quiz>Cerrar</button>
      <button class="btn-linea" id="quiz-ver-progreso">Ver mi progreso</button>
      <button class="btn-roja" id="quiz-otra">Intentar de nuevo</button>
    </div>`;
  $('#quiz-otra').onclick = iniciarEvaluacion;
  $('#quiz-ver-progreso').onclick = () => { cerrarModal(); mostrarProgreso(); };
  $('#quiz-cuerpo').querySelectorAll('[data-repasar]').forEach(b => b.onclick = () => { cerrarModal(); repasarTema(b.dataset.repasar); });
  ultimoGuardado = { nota, correctas, total: TOTAL, duracion_seg: seg, detalle: respuestas };
  guardar();
}

async function guardar() {
  const estado = $('#quiz-guardado');
  const sb = obtenerCliente(), u = obtenerUsuario();
  if (!sb || !u) { estado.className = 'quiz-guardado error'; estado.textContent = 'No se pudo guardar: no hay sesión activa.'; return; }
  estado.className = 'quiz-guardado'; estado.textContent = 'Guardando tu nota…';
  const { error } = await sb.from('evaluaciones').insert(ultimoGuardado);
  if (error) {
    console.error('[NeumoSpace] Error al guardar la nota', error);
    estado.className = 'quiz-guardado error';
    estado.innerHTML = `No se pudo guardar la nota. <button class="link-btn" id="quiz-reintentar">Reintentar</button>`;
    $('#quiz-reintentar').onclick = guardar;
    return;
  }
  estado.className = 'quiz-guardado ok';
  estado.textContent = '✓ Nota guardada en tu historial';
  cargarProgreso();
}

// Botón para repasar un tema: estructura → visor 3D · tabaco → pulmón de fumador · enfermedad → su ficha
function botonRepaso(t) {
  const texto = esEstructura(t) ? `Ver ${NOMBRES[t]} en 3D` : t === 'tabaco' ? 'Ver pulmón de fumador' : `Ficha: ${NOMBRES[t]}`;
  return `<button class="pill pill-linea pill-chica" data-repasar="${t}">${escapar(texto)}</button>`;
}
function repasarTema(t) {
  ocultarProgreso();                                 // si se repasa desde Mi progreso, se vuelve a la página
  if (esEstructura(t)) document.dispatchEvent(new CustomEvent('neumo:ver-parte', { detail: t }));
  else if (t === 'tabaco') document.dispatchEvent(new CustomEvent('neumo:ver-fumador'));
  else document.dispatchEvent(new CustomEvent('neumo:ver-ficha', { detail: t }));
}

// ------------------------------------------------------------------ Mi progreso (dashboard de cada estudiante)
// Lee los intentos del estudiante (RLS: cada uno solo ve los suyos) y muestra:
// resumen, evolución de la nota, aciertos por tema, temas para reforzar e historial.
const fmt = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const fFecha = (s, hora) => new Date(s).toLocaleString('es-PE', hora ? { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: 'short' });
const fTiempo = (seg) => seg == null ? '—' : `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
let datosProgreso = [];

async function cargarProgreso() {
  const caja = $('#progreso'); if (!caja) return;
  const u = obtenerUsuario(), sb = obtenerCliente();
  if (!CONFIGURADO) { caja.innerHTML = `<p class="hist-vacio">Falta conectar Supabase (js/config.js) para guardar notas.</p>`; return; }
  if (!u || !sb) {
    caja.innerHTML = `<div class="prog-vacio"><p>Inicia sesión para ver tu progreso: tus notas, cómo vas mejorando y qué temas te conviene reforzar.</p><button class="pill pill-blanca pill-chica" data-ingresar-hist>Ingresar</button></div>`;
    caja.querySelector('[data-ingresar-hist]').onclick = () => exigirSesion();
    return;
  }
  caja.innerHTML = `<p class="hist-vacio">Cargando tu progreso…</p>`;
  const { data, error } = await sb.from('evaluaciones')
    .select('id, nota, correctas, total, duracion_seg, detalle, creado_en')
    .order('creado_en', { ascending: false }).limit(60);
  if (error) { caja.innerHTML = `<p class="hist-vacio">No se pudo cargar tu progreso.</p>`; console.error(error); return; }
  if (!data.length) {
    caja.innerHTML = `<div class="prog-vacio"><p>Aún no rindes ninguna autoevaluación. Cuando termines la primera, aquí verás tu nota, tu evolución y los temas a reforzar.</p><button class="pill pill-blanca pill-chica" data-accion-dash="evaluar">Comenzar ahora</button></div>`;
    caja.querySelector('[data-accion-dash]').onclick = iniciarEvaluacion;
    return;
  }
  datosProgreso = data.slice().reverse();          // del más antiguo al más reciente
  pintarProgreso();
}

function estadisticasPorTema(intentos) {
  const t = {};
  for (const it of intentos) for (const r of (it.detalle || [])) {
    if (!r || !NOMBRES[r.parte]) continue;
    (t[r.parte] ||= { tema: r.parte, bien: 0, total: 0 });
    t[r.parte].total++; if (r.acierto) t[r.parte].bien++;
  }
  return Object.values(t).map(x => ({ ...x, pct: x.bien / x.total })).sort((a, b) => b.pct - a.pct || b.total - a.total);
}

function pintarProgreso() {
  const caja = $('#progreso'); const d = datosProgreso; if (!caja || !d.length) return;
  const notas = d.map(x => +x.nota);
  const ultima = notas.at(-1), previa = notas.length > 1 ? notas.at(-2) : null;
  const mejor = Math.max(...notas), prom = notas.reduce((a, b) => a + b, 0) / notas.length;
  const aprobados = notas.filter(n => n >= 11).length;
  const temas = estadisticasPorTema(d);
  const reforzar = temas.filter(t => t.pct < 0.6).sort((a, b) => a.pct - b.pct).slice(0, 3);
  const delta = previa == null ? '' : ultima > previa ? `<span class="delta sube">▲ ${fmt(ultima - previa)} vs. el anterior</span>`
    : ultima < previa ? `<span class="delta baja">▼ ${fmt(previa - ultima)} vs. el anterior</span>` : `<span class="delta">= igual que el anterior</span>`;

  caja.innerHTML = `
    <div class="kpis">
      <div class="kpi"><span>Última nota</span><b>${fmt(ultima)}<small>/20</small></b>${delta}</div>
      <div class="kpi"><span>Mejor nota</span><b>${fmt(mejor)}<small>/20</small></b></div>
      <div class="kpi"><span>Promedio</span><b>${fmt(prom)}<small>/20</small></b></div>
      <div class="kpi"><span>Intentos</span><b>${d.length}</b><span class="delta">${aprobados} aprobado${aprobados === 1 ? '' : 's'} (11 o más)</span></div>
    </div>
    <div class="dash-grid">
      <section class="dash-card dash-linea">
        <h4>Evolución de tu nota</h4>
        <p class="dash-sub">Nota de cada intento, sobre 20. La línea punteada marca el aprobado (11).</p>
        <div class="grafico-linea" id="grafico-notas" role="img" aria-label="Evolución de la nota en ${d.length} intentos"></div>
      </section>
      <section class="dash-card">
        <h4>Aciertos por tema</h4>
        <p class="dash-sub">Porcentaje de respuestas correctas en todos tus intentos. En rojo, los temas con menos del 60 %.</p>
        <div class="barras-tema">${temas.map(t => `
          <div class="barra-tema${t.pct < 0.6 ? ' flojo' : ''}" title="${escapar(NOMBRES[t.tema])}: ${t.bien} de ${t.total} correctas">
            <span class="bt-nombre">${escapar(NOMBRES[t.tema])}</span>
            <span class="bt-pista"><i style="width:${Math.max(2, t.pct * 100)}%"></i></span>
            <span class="bt-valor"><b>${Math.round(t.pct * 100)} %</b> ${t.bien}/${t.total}</span>
          </div>`).join('')}
        </div>
      </section>
      <section class="dash-card">
        <h4>Para reforzar</h4>
        ${reforzar.length ? `<p class="dash-sub">Temas con menos del 60 % de aciertos.</p>
          <ul class="reforzar">${reforzar.map(t => `<li><div><b>${escapar(NOMBRES[t.tema])}</b><small>${t.bien} de ${t.total} correctas</small></div>${botonRepaso(t.tema)}</li>`).join('')}</ul>`
        : `<p class="dash-sub">¡Bien! Tienes 60 % o más de aciertos en todos los temas que has respondido.</p>`}
        <button class="btn-roja dash-btn" data-accion-dash="evaluar">Nueva autoevaluación</button>
      </section>
      <section class="dash-card">
        <h4>Historial</h4>
        <ul class="hist-lista">${d.slice().reverse().slice(0, 12).map((x, i) => `
          <li><span class="hist-n">#${d.length - i}</span><span class="hist-fecha">${fFecha(x.creado_en, true)}</span><span class="hist-ok">${x.correctas}/${x.total} · ${fTiempo(x.duracion_seg)} min</span><b class="${+x.nota >= 11 ? 'aprobado' : 'desaprobado'}">${fmt(+x.nota)}</b></li>`).join('')}
        </ul>
      </section>
    </div>`;
  caja.querySelectorAll('[data-repasar]').forEach(b => b.onclick = () => repasarTema(b.dataset.repasar));
  caja.querySelectorAll('[data-accion-dash]').forEach(b => b.onclick = iniciarEvaluacion);
  dibujarLinea();
}

// Gráfico de línea en SVG (sin librerías): nota por intento, con referencia de aprobado y lectura al pasar el puntero
function dibujarLinea() {
  const cont = $('#grafico-notas'); if (!cont) return;
  const d = datosProgreso, W = Math.max(280, cont.clientWidth), H = 220;
  const m = { t: 18, r: 18, b: 30, l: 34 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const n = d.length;
  const x = (i) => m.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v) => m.t + ih - (v / 20) * ih;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
  const el = (tag, at) => { const e = document.createElementNS(ns, tag); for (const k in at) e.setAttribute(k, at[k]); svg.appendChild(e); return e; };
  for (const v of [0, 5, 10, 15, 20]) {                         // rejilla discreta
    el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), class: 'g-rejilla' });
    el('text', { x: m.l - 8, y: y(v) + 4, class: 'g-eje', 'text-anchor': 'end' }).textContent = v;
  }
  el('line', { x1: m.l, x2: W - m.r, y1: y(11), y2: y(11), class: 'g-aprob' });
  el('text', { x: W - m.r, y: y(11) - 6, class: 'g-aprob-txt', 'text-anchor': 'end' }).textContent = 'Aprobado (11)';
  const paso = Math.max(1, Math.ceil(n / 8));                    // etiquetas del eje x sin amontonarse
  d.forEach((_, i) => { if (i % paso === 0 || i === n - 1) el('text', { x: x(i), y: H - 8, class: 'g-eje', 'text-anchor': 'middle' }).textContent = '#' + (i + 1); });
  if (n > 1) el('path', { d: d.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(+p.nota).toFixed(1)}`).join(' '), class: 'g-linea' });
  d.forEach((p, i) => el('circle', { cx: x(i), cy: y(+p.nota), r: n > 25 ? 3 : 4.5, class: 'g-punto' + (+p.nota >= 11 ? '' : ' bajo') }));
  const ult = d.at(-1);                                          // la última nota, rotulada
  el('text', { x: Math.min(x(n - 1), W - m.r - 4), y: y(+ult.nota) - 10, class: 'g-rotulo', 'text-anchor': n === 1 ? 'middle' : 'end' }).textContent = fmt(+ult.nota);
  const cruz = el('line', { y1: m.t, y2: m.t + ih, class: 'g-cruz', visibility: 'hidden' });
  const marca = el('circle', { r: 7, class: 'g-marca', visibility: 'hidden' });
  const zona = el('rect', { x: m.l - 10, y: 0, width: iw + 20, height: H, fill: 'transparent', tabindex: 0 });
  cont.replaceChildren(svg);
  const tt = document.createElement('div'); tt.className = 'g-tooltip'; tt.hidden = true; cont.appendChild(tt);
  const mostrar = (i) => {
    const p = d[i]; const cx = x(i), cy = y(+p.nota);
    cruz.setAttribute('x1', cx); cruz.setAttribute('x2', cx); cruz.setAttribute('visibility', 'visible');
    marca.setAttribute('cx', cx); marca.setAttribute('cy', cy); marca.setAttribute('visibility', 'visible');
    tt.replaceChildren();
    const b = document.createElement('b'); b.textContent = fmt(+p.nota) + ' / 20';
    const s1 = document.createElement('span'); s1.textContent = `Intento #${i + 1} · ${fFecha(p.creado_en, true)}`;
    const s2 = document.createElement('span'); s2.textContent = `${p.correctas} de ${p.total} correctas`;
    tt.append(b, s1, s2); tt.hidden = false;
    tt.style.left = Math.min(Math.max(cx, 80), W - 80) + 'px'; tt.style.top = Math.max(cy - 12, 10) + 'px';
  };
  const ocultar = () => { cruz.setAttribute('visibility', 'hidden'); marca.setAttribute('visibility', 'hidden'); tt.hidden = true; };
  let actualI = n - 1;
  zona.addEventListener('pointermove', (e) => {
    const r = svg.getBoundingClientRect(); const px = (e.clientX - r.left) * (W / r.width);
    actualI = n === 1 ? 0 : Math.round(Math.min(Math.max((px - m.l) / iw, 0), 1) * (n - 1)); mostrar(actualI);
  });
  zona.addEventListener('pointerleave', ocultar);
  zona.addEventListener('focus', () => mostrar(actualI));
  zona.addEventListener('blur', ocultar);
  zona.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { actualI = Math.max(0, actualI - 1); mostrar(actualI); }
    if (e.key === 'ArrowRight') { actualI = Math.min(n - 1, actualI + 1); mostrar(actualI); }
  });
}
let tRedim;
new ResizeObserver(() => { clearTimeout(tRedim); tRedim = setTimeout(() => { if (datosProgreso.length && $('#grafico-notas')) dibujarLinea(); }, 120); }).observe(document.body);

// ------------------------------------------------------------------ Conexiones
document.querySelectorAll('[data-accion="evaluar"]').forEach(b => b.addEventListener('click', (e) => { e.preventDefault(); iniciarEvaluacion(); }));
$('#modal-quiz').addEventListener('click', (e) => {
  if (e.target.id === 'modal-quiz' || e.target.closest('[data-cerrar-quiz]')) cerrarModal();
});
document.addEventListener('keydown', (e) => {
  if (!$('#modal-quiz').classList.contains('abierto')) return;
  if (e.key === 'Escape') cerrarModal();
  const k = 'abcd'.indexOf(e.key.toLowerCase());
  if (k >= 0 && preguntas[actual] && !respuestas[actual] && $('#quiz-cuerpo .quiz-op')) responder(k);
  if (e.key === 'Enter' && $('#quiz-sig') && !$('#quiz-sig').disabled) { e.preventDefault(); $('#quiz-sig').click(); }
});
alCambiarSesion(() => cargarProgreso());
// «Mi progreso» se abre a pantalla completa dentro de la landing (como el visor 3D) y solo al pulsarlo
export function mostrarProgreso() {
  const vista = $('#mi-progreso'); if (!vista) return;
  vista.hidden = false; vista.scrollTop = 0;
  document.body.classList.add('progreso-abierto');
  document.querySelectorAll('[data-accion="progreso"]').forEach(b => b.setAttribute('aria-expanded', 'true'));
  cargarProgreso();
  vista.querySelector('[data-cerrar-progreso]')?.focus({ preventScroll: true });
}
function ocultarProgreso() {
  const vista = $('#mi-progreso'); if (!vista || vista.hidden) return;
  vista.hidden = true;
  document.body.classList.remove('progreso-abierto');
  document.querySelectorAll('[data-accion="progreso"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#mi-progreso')?.hidden && !document.querySelector('.modal.abierto')) ocultarProgreso();
});
document.querySelectorAll('[data-accion="progreso"]').forEach(b => b.addEventListener('click', (e) => { e.preventDefault(); mostrarProgreso(); }));
document.querySelectorAll('[data-cerrar-progreso]').forEach(b => b.addEventListener('click', ocultarProgreso));
document.addEventListener('neumo:sesion-cerrada', cerrarModal);
