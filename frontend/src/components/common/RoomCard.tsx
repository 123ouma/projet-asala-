import { BedDouble, Eye, Pencil, Trash2, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Room } from '../../types';
import simple from '../../assets/images/simple.jpg';
import double from '../../assets/images/double.jpg';
import suite from '../../assets/images/suite.jpg';
import { Badge, Button } from './UI';
import { labels, money } from '../../utils/format';
export const roomImages = { SIMPLE: simple, DOUBLE: double, SUITE: suite };
export function RoomCard({
  room,
  onView,
  onEdit,
  onDelete,
  onReserve,
  index = 0,
}: {
  room: Room;
  onView?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onReserve?: () => void;
  index?: number;
}) {
  return (
    <motion.article
      className="room-card"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 8) * 0.04 }}
    >
      <div className="room-image">
        <img
          src={roomImages[room.type]}
          alt={`Ambiance de chambre ${labels[room.type].toLowerCase()}`}
          loading="lazy"
        />
        <span className="room-type">
          <BedDouble size={13} />
          {labels[room.type]}
        </span>
        <div className="room-image-badge">
          <Badge value={room.etat} />
        </div>
      </div>
      <div className="room-content">
        <div className="room-heading">
          <div>
            <p className="eyebrow">VOTRE COLLECTION</p>
            <h3>Chambre {room.numero}</h3>
          </div>
          <span className="room-number">{room.numero}</span>
        </div>
        <div className="room-bottom">
          <p className="room-price">
            {money(room.prix)}
            <span> / nuit</span>
          </p>
          <div className="action-buttons">
            {onView && (
              <button
                aria-label={`Détails chambre ${room.numero}`}
                className="icon-button"
                onClick={onView}
              >
                <Eye size={17} />
              </button>
            )}
            {onEdit && (
              <button
                aria-label={`Modifier chambre ${room.numero}`}
                className="icon-button"
                onClick={onEdit}
              >
                <Pencil size={16} />
              </button>
            )}
            {onDelete && (
              <button
                aria-label={`Supprimer chambre ${room.numero}`}
                className="icon-button danger-text"
                onClick={onDelete}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
        {onReserve && (
          <Button variant="secondary" className="room-reserve" onClick={onReserve}>
            Réserver cette chambre
            <ArrowUpRight size={16} />
          </Button>
        )}
      </div>
    </motion.article>
  );
}
